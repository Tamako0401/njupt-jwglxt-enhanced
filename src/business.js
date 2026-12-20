import {schoolSite} from './site.js'
import {datePickers} from './shell.js'
import {pdfAction} from './timetable-pdf.js'
import {liveLists} from './native-lists.js'
import {enrichCalendar,hideSchoolSwitch} from './course-list.js'
import {independentNav} from './workspace.js'
import workspaceCSS from './workspace.css'
import choicesCSS from './choices.css'
import {createDataView} from './data-view.js'
import {parseTimetable,calendarView} from './calendar.js'
import calendarCSS from './calendar.css'
import {createApp,ref,shallowRef,h} from 'vue'
import {icon,action,Card,Search,theme,css} from './panel.js'
import local from './business.css'
import gradeStyles from './grade.css'
import {evaluationPage} from './evaluation.js'
import {evaluationReview} from './evaluation-review.js'
import {queryDialogs} from './query-dialogs.js'
import {gradeCards,gradeView,gradeSummary,gradeSwitch,prepareGrades} from './grade.js'
import {allTerms,completeness,readAllGrades,gradeHistory,excludedCourses,activeProfileTab,profileTab} from './results-loader.js'
import {Teleport} from 'vue'
const rootPage=document.documentElement
const text=n=>(n?.innerText||n?.textContent||'').trim().replace(/\s+/g,' ')
const all=(s,n=document)=>[...n.querySelectorAll(s)]
const special='.modal,.ui-dialog,[role=dialog],.popover,.dropdown-menu,.navbar,.ui-pg-table,.ui-jqgrid-htable,.ui-jqgrid-ftable,'+datePickers
const kindRules=[
  ['week','个人课表','cal',/课表|xskbcx|kbcx/i],
  ['grade','成绩查询','score',/(?:成绩(?:信息)?|绩点)查询(?:$|[（(【\s])/],
  ['roster','选课名单查询','list',/选课名单|选课结果查询|xkmdcx/i],
  ['exam','考试安排','cal',/考试信息|考试安排|考试查询|kscx|xskscx/i],
  ['evaluate','教学评价','chat',/评价|评教|xspj|jxp(j|g)/i],
  ['request','报名申请','form',/申请|报名|替代|缓考|重修|bmx|bmgl|bmxx|sqgl/i],
  ['profile','信息维护','user',/维护|学籍|个人信息|基本信息|xsxx|xjxx/i],
  ['books','教材预订','book',/教材|jczy|jcyd/i],
  ['plan','培养与学业','list',/培养|学分|毕业审核|学业|执行计划|修读|学程|pyfa|zxjh|xysf|bysh/i],
  ['room','教室与借用','cal',/教室|场地|空闲|场所|校区|教楼|cdjy|jsjy|kxcd/i],
  ['exam','考试安排','cal',/考务|考试|考场|准考证|补考|缓考|等级考|ksxx/i],
  ['request','实践与项目','form',/实践|实习|创新|竞赛|论文|毕设|项目|学科|第二课堂|转专业|辅修|免修|免听|退课|替换/i],
  ['profile','个人资料','user',/个人|学籍|学生证|联系方式|照片|档案|异动|注册|银行卡|基本资料|联系方式/],
  ['query','信息查询','query',/查询|名单|培养方案|执行计划/],
  ['course','课程选择','plus',/选课|预选|kcyx|xkgl|xsxk|zzxk/i],
]
function detect(){
  const raw=(document.title||'').split(/\s+[-|]\s+/)[0].trim()
  const heading=text(document.querySelector('.breadcrumb li:last-child,.page-header h1,.title-top,h1'))
  const label=[raw,heading].find(s=>s && s.length<42 && !/教务管理系统|教学管理信息服务平台|^首页$/.test(s))
  let rule=kindRules.find(r=>r[3].test(label||''))||kindRules.find(r=>r[3].test(location.pathname))
  if(document.querySelector('.timetable,.timetable1,.kbcontent')&&!/成绩/.test(label||''))rule=kindRules[0]
  // Inside an embedded menu tab the title may still be the portal title.
  if(/\/cjcx\/cjcx_cxDgXscj\./i.test(location.pathname))rule=kindRules.find(r=>r[0]==='grade')
  if(/查询空闲教室|空闲教室查询/.test(label||'')||document.querySelector('#azcjy_div .selectTH'))rule=kindRules.find(r=>r[0]==='room')
  const [kind,fallback,glyph]=rule||['other','教务服务','all']
  const tab=activeProfileTab()
  return {kind:tab||kind,tab,name:label||fallback,glyph}
}
function controls(kind){
  const scope=all('input,textarea,select').filter(e=>!e.closest(special)&&!e.disabled && !['hidden','button','submit','reset','image'].includes(e.type) && (e.getClientRects().length||e.closest('label')?.getClientRects().length))
  if(kind==='evaluate'){
    const questions=new Map()
    const radios=scope.filter(el=>el.type==='radio'&&el.name)
    const ratings=radios.filter(el=>el.closest('.panel-pjdx,[data-evaluation-question]'))
    for(const el of ratings.length?ratings:radios){
      const id=String([...document.forms].indexOf(el.form))+'-'+el.name
      if(!questions.has(id))questions.set(id,[])
      questions.get(id).push(el)
    }
    const pending=[...questions.values()].filter(g=>!g.some(x=>x.checked))
    if(questions.size)return {groups:ratings.length?[...questions.values()]:null,line:'单选题已完成 '+(questions.size-pending.length)+' / '+questions.size,first:pending[0]?.[0],button:'下一道未选题'}
  }
  const req=scope.filter(e=>e.matches('[required],[aria-required=true]'))
  const pending=req.filter(e=>e.validity?.valueMissing || (!e.required && !e.value.trim()))
  if(req.length)return {line:'必填控件已填写 '+(req.length-pending.length)+' / '+req.length,first:pending[0],button:'定位未填项'}
  return {}
}
function report(table){
  const grid=table.closest('.ui-jqgrid')
  const head=grid?.querySelector('.ui-jqgrid-htable')||table
  const labels=head.querySelector('tr.ui-jqgrid-labels')||all('thead tr',head).at(-1) || (table.rows[0]?.querySelector('th')||/成绩分项|分项成绩|课程名称.*(?:成绩|绩点)/.test(text(table.rows[0]))?table.rows[0]:null)
  if(!labels)return null
  const headers=[...labels.cells].map((el,index)=>({name:text(el.querySelector('.ui-jqgrid-sortable')||el).replace(/排序$/,''),index,el}))
  const cols=headers.filter(c=>c.name && c.el.style.display!=='none' && getComputedStyle(c.el).display!=='none')
  if(cols.length<2)return null
  const rows=[...table.tBodies].flatMap(t=>[...t.rows]).filter(r=>r!==labels && !r.matches('.jqgfirstrow,.jqgroup,.footrow,.ui-subgrid,[hidden],.hidden,.hide') && r.style.display!=='none' && r.cells.length>1)
  if(!rows.length)return null
  const names=cols.map(c=>c.name).join(' ')
  const interactive=!!table.querySelector('a,button,select,textarea,input:not([type=hidden]),[onclick],[role=button],[contenteditable]')||/操作|选中|选择$/.test(names)
  const title=cols.find(c=>/课程名称|课程名|教学班名称|教材名称|项目名称|考试名称|课程$|名称$/.test(c.name))||cols.find(c=>!/^序号|^编号|^学年/.test(c.name))||cols[0]
  const score=cols.find(c=>/^(总评成绩|成绩|最终成绩|分数|课程成绩|得分|分项成绩)$/.test(c.name))
  return {table,grid,rows,cols,headers,names,title,score,interactive}
}
function jump(node){
  const target=node.closest('tr,.form-group,.panel,.question')||node
  target.scrollIntoView({block:'center',behavior:'smooth'})
  target.querySelector('.ny-eval-scale')?.shadowRoot?.querySelector('[role=slider]')?.focus({preventScroll:true})
  target.classList.add('ny-jump')
  setTimeout(()=>target.classList.remove('ny-jump'),1600)
}
export function mountBusiness({root,topLevel}){
  const style=document.createElement('style')
  style.textContent=theme+'\n'+css+'\n'+local+'\n'+calendarCSS+'\n'+workspaceCSS+'\n'+choicesCSS+'\n'+gradeStyles
  const target=document.createElement('div')
  target.className='desktop app'+(topLevel?'':' frame')
  root.append(style,target)
  const holder=document.createElement('div')
  holder.className='ny-output'
  // Inside a horizontal timetable, deliver vertical wheel input to the document.
  holder.addEventListener('wheel',event=>{
    if(event.ctrlKey||event.shiftKey||event.defaultPrevented||Math.abs(event.deltaY)<=Math.abs(event.deltaX))return
    const path=event.composedPath()
    if(!path.some(node=>node.classList?.contains('calendar-body'))||
       path.some(node=>node.classList?.contains('mi-options')||node.matches?.('input,textarea,select,[role=listbox]')))return
    const scroll=document.scrollingElement
    if(!scroll)return
    const unit=event.deltaMode===1?18:event.deltaMode===2?innerHeight:1
    const before=scroll.scrollTop
    scroll.scrollTop+=event.deltaY*unit
    if(before!==scroll.scrollTop&&event.cancelable)event.preventDefault()
  },{passive:false})
  const cardRoot=holder.attachShadow({mode:'open'})
  const recordStyle=style.cloneNode(true)
  const container=document.createElement('div')
  container.className='desktop app'
  cardRoot.append(recordStyle,container)
  const direct=topLevel?independentNav(icon):null
  const print=pdfAction()
  const nativeLists=liveLists()
  const syncDialogs=queryDialogs(style,report)
  const syncEvaluation=evaluationPage()
  const reviewOpen=ref(false)
  const renderCalendar=calendarView()
  const renderData=createDataView()
  const renderGrades=gradeView()
  const gradeMode=ref('table')
  const historical=shallowRef(null)
  const busy=ref(false),unavailable=ref(false)
  function readHistory(){
    if(busy.value||activeProfileTab()!=='grade')return
    busy.value=true
    unavailable.value=false
    readAllGrades().then(summary=>{
      historical.value=summary
      if(view.value.tab==='grade')schedule()
    }).catch(()=>{unavailable.value=true}).finally(()=>{busy.value=false})
  }
  const view=shallowRef({}),term=ref(''),mode=ref('cards'),position=ref(0),day=ref(-1)
  let timer,prior,marked=[],hiddenTable,activeDay=[],matches=[]
  function clear(){
    if(hiddenTable)hiddenTable.removeAttribute('data-ny-replaced')
    hiddenTable=null
    for(const n of [...marked,...activeDay]){n.removeAttribute('data-ny-hit');n.removeAttribute('data-ny-day')}
    marked=[];activeDay=[];matches=[]
  }
  function update(){
    clear()
    const {report:r,kind,week}=view.value
    if(rootPage.dataset.nymx!=='on')return
    if(view.value.calendar){
      hiddenTable=week
      const anchor=week.closest('.sccon,.ny-table-frame,.ui-jqgrid')||week
      if(holder.nextSibling!==anchor)anchor.before(holder)
      holder.hidden=false
      hiddenTable=week.closest('.sccon,.ui-jqgrid-view')||week
      hiddenTable.setAttribute('data-ny-replaced','')
    }else if(r?.cards){
      hiddenTable=r.grid?.querySelector('.ui-jqgrid-view')||r.table
      const anchor=r.grid||r.table.closest('.ny-table-frame')||r.table
      if(holder.nextSibling!==anchor)anchor.before(holder)
      holder.hidden=false
      hiddenTable.setAttribute('data-ny-replaced','')
    }
    if(!hiddenTable)holder.hidden=true
    const q=term.value.trim().toLowerCase()
    if(!q)return
    const filtered=view.value.search.filter(item=>item.content.toLowerCase().includes(q))
    matches=filtered.map(x=>x.node)
    if(!hiddenTable)for(const el of matches){el.dataset.nyHit='';marked.push(el)}
  }
  function refresh(){
    nativeLists.reset()
    clear()
    if(rootPage.dataset.nymx!=='on')return
    const info=detect()
    const {kind}=info
    rootPage.dataset.nybiz=kind
    if(topLevel)rootPage.dataset.nytop=''
    syncDialogs(kind)
    syncEvaluation(kind==='evaluate')
    const visible=el=>!el.closest(special+',.tab-pane:not(.active),[hidden],.hidden,.hide') && el.getClientRects().length
    const weekTables=all('table').filter(t=>t.matches('.timetable,.timetable1,#kbtable,.kbtable,table#myTab')||t.querySelector('.kbcontent')||kind==='week'&&[...t.rows].slice(0,8).some(row=>/课表信息|课程详情|课程信息/.test(row.textContent)&&/节次/.test(row.textContent))).filter(visible)
    let calendar=weekTables.map(parseTimetable).filter(Boolean).sort((a,b)=>b.events.length-a.events.length)[0]
    if(calendar&&!calendar.fromList&&!calendar.datedGrid)enrichCalendar(calendar,document)
    if(kind==='week')hideSchoolSwitch(!!calendar)
    const nativeCount=nativeLists.reconcile(kind==='week'&&!/班级课表|教师课表/.test(info.name)&&!/\/kbdy\//.test(location.pathname),new Set(weekTables))
    const week=calendar?.table||weekTables[0]||null
    for(const control of all('button,a,input[type=button]')){
      if(control.closest('.modal,.ui-dialog,.layui-layer,[role=dialog],dialog'))continue
      const label=(control.value||control.textContent||control.title||'').replace(/\s/g,'')
      control.toggleAttribute('data-ny-print-old',!!(calendar||nativeCount)&&/^(?:导出|输出|打印|下载)(?:课表)?PDF(?:文件|课表)?$/i.test(label))
    }
    const candidates=all('table').filter(t=>!t.closest('.sccon')&&!t.querySelector('.selectTH')&&!(kind==='room'&&t.closest('#searchForm'))).filter(t=>t.matches('.ui-jqgrid-btable,.table,[id]')||t.tHead||t.rows[0]?.querySelector('th')).filter(t=>t!==week && visible(t) && !t.matches('.timetable,.timetable1'))
    const reports=kind==='evaluate'||rootPage.hasAttribute('data-ny-retake')?[]:candidates.filter(t=>!info.tab||profileTab(t)===info.tab).map(report).filter(Boolean)
    const r=(kind==='grade'&&reports.find(r=>r.score&&/课程/.test(r.names)))||reports.find(r=>/课程名称|教材名称|项目名称|课程名/.test(r.names))||reports[0]
    if(r){
      r.cards=kind!=='course'&&kind!=='roster'&&!/教材明细查询|教材领用明细/.test(info.name)&&!location.pathname.includes('/jcmxcx/')&&!nativeCount && !calendar && !r.interactive && !r.table.querySelector('table') && !r.table.closest('td,th') && !r.table.tFoot && !r.table.caption && !r.grid?.querySelector('.ui-jqgrid-htable input,.ui-jqgrid-htable button,.ui-jqgrid-ftable') && !r.table.querySelector('thead input,thead button,thead a') && !r.table.querySelector('img,svg,canvas,video,.jqgroup,.ui-subgrid') && r.cols.every(c=>c.name) && r.rows.length<=400 && reports.length===1 && !r.grid?.querySelector('.ui-userdata button,.ui-userdata a,.ui-userdata input,.ui-jqgrid-titlebar button') && !r.table.querySelector('[rowspan],[colspan]:not([colspan="1"])')
      if(r.cards && r.rows.some(row=>row.cells.length<=r.cols.at(-1).index))r.cards=false
      if(r.cards){
        r.records=r.rows.map(node=>{
          const values=r.cols.map(c=>({name:c.name,value:text(node.cells[c.index]),col:c}))
          return {node,values,content:values.map(v=>v.value).join(' ')}
        })
      }
    }
    if(r&&kind==='grade'&&!calendar&&!nativeCount){
      // The profile grid omits 课程归属. Use the full student grade
      // record for this field and never report an unverified profile GPA.
      const needsCheck=info.tab==='grade'&&schoolSite&&r.score&&!r.headers.some(c=>/课程归属|课程所属/.test(c.name))
      if(needsCheck){
        if(!historical.value?.excluded&&!busy.value&&!unavailable.value)readHistory()
        r.verifying=!historical.value?.excluded
        r.excluded=excludedCourses(r,historical.value?.excluded)
      }
      prepareGrades(r)
      r.incomplete=completeness(r.table).multiple
      r.all=allTerms(r.table.closest('.tab-pane')||document)
      if(!needsCheck&&r.summary&&r.all&&!r.incomplete){
        historical.value=info.tab?{...r.summary,...gradeHistory(r.rows,r.cols,r.gradeFields)}:r.summary
      }
    }
    const split=kind==='course' && document.querySelector('.right_table_head')
    const nodes=split?all('tr').filter(el=>visible(el) && !el.closest('.right_table_head') && !el.querySelector('table') && text(el)):week?all('.kbcontent,.festival,.kbcontent1,td',week).filter(n=>!n.querySelector('.kbcontent,.kbcontent1') && text(n)):
      r?reports.flatMap(report=>report.rows):all('.form-group,.question,.panel-title,.list-group-item,.course-item,tr').filter(visible)
    const search=r?.records||nodes.map(node=>({node,content:text(node)}))
    const controlsInfo=controls(kind)
    if(prior!==r?.table){position.value=0;prior=r?.table}
    const sections=nativeCount?[]:reports.map((item,i)=>({label:text(item.table.caption)||text(item.grid?.querySelector('.ui-jqgrid-title'))||'表格 '+(i+1),table:item.grid||item.table}))
    view.value={...info,nativeCount,calendar,report:r,week,search,controls:controlsInfo,sections}
    update()
  }
  function focusNext(){
    if(!matches.length)return
    jump(matches[position.value%matches.length])
    position.value++
  }
  function find(value){
    term.value=value;position.value=0
    update()
  }

  const render=()=>{
    const {name,kind,glyph,report:r,week,search,controls:c}=view.value
    if(!name)return null
    const calendar=view.value.calendar
    const records=r?.cards?r.records.filter(x=>x.content.toLowerCase().includes(term.value.trim().toLowerCase())):null
    const tools=[]
    if(!calendar&&view.value.nativeCount)tools.push(print(null))
    if(!records && view.value.sections?.length>1)tools.push(h('div',{class:'days'},view.value.sections.map(({label,table})=>h('button',{onClick:()=>jump(table)},label))))
    if(c.line)tools.push(h('span',{class:'progress'},c.line))
    if(c.first)tools.push(action(c.button,()=>{
      const pending=kind==='evaluate'?controls(kind).first:c.first
      if(pending?.isConnected)jump(pending)
    }))
    if(kind==='evaluate'&&c.groups){
      tools.push(action(reviewOpen.value?'收起检查':'一键检查',()=>{
        reviewOpen.value=!reviewOpen.value
        if(reviewOpen.value)refresh()
      }))
      if(reviewOpen.value)tools.push(h('div',{class:'evaluation-review',role:'status'},
        evaluationReview(c.groups).map(line=>h('p',line))))
    }
    const graded=!!(r?.gradeFields?.point||r?.gradeFields?.weighted)
    const extra=graded&&records?gradeSwitch(gradeMode.value,m=>{gradeMode.value=m}):null
    if(kind==='grade'&&r?.summary){
      const scope=r.incomplete?'本页':r.all?'全部学期':'筛选结果'
      if(r.verifying)tools.push(h('div',{class:'grade-summary'},[
        unavailable.value?h('div',{class:'grade-unavailable'},['未能核对课程归属，暂不显示平均绩点',action('重试',readHistory)]):h('span','正在核对课程归属…'),extra]))
      else tools.push(gradeSummary(r.summary,scope,extra))
      if((!r.all||r.incomplete)&&historical.value)tools.push(h('small','全部学期平均学分绩点 '+historical.value.average))
    }
    if(r?.cards&&!graded)tools.push(action(mode.value==='cards'?'表格视图':'卡片视图',()=>{mode.value=mode.value==='cards'?'table':'cards';update()}))
    return h('div',{class:'content'},[
      h('div',{class:'top page-heading'},[
        null,
        h('h1',[icon(glyph,24),name]),
        direct?direct():null
      ]),
      tools.length?h('div',{class:'tools'},tools):null,
      calendar?h(Teleport,{to:container},[renderCalendar(calendar,term.value)]):records?h(Teleport,{to:container},[r.gradeFields?(graded?gradeMode.value:mode.value)==='table'?renderGrades(r,records):gradeCards(r,records):mode.value==='table'?renderData(r,records):h('div',{class:'results'},[
        h('h2','本页 '+records.length+' 条记录'),
        h('div',{class:'records'},records.map(({values})=>{
          const title=values.find(v=>v.col===r.title)?.value
          const result=values.find(v=>v.col===r.score)?.value
          return h(Card,{},()=>h('div',{class:'record'},[
            h('div',{class:'rowtitle'},[h('b',title||'—'),result?h('strong',[h('small',r.score.name),result]):null]),
            h('dl',values.filter(v=>v.col!==r.title && v.col!==r.score && v.value).flatMap(v=>[h('dt',v.name),h('dd',v.value)]))
          ]))
        }))
      ])]):null
    ])
  }
  refresh()
  createApp({render}).mount(target)
  function schedule(){
    clearTimeout(timer)
    timer=setTimeout(refresh,100)
  }
  const observer=new MutationObserver(rs=>{
    const evaluation=rootPage.dataset.nybiz==='evaluate'
    if(rs.some(r=>r.target!==holder && (r.type!=='attributes'||(r.attributeName!=='aria-label'&&r.target.matches('.tab-pane,table,tbody,tr,.ui-jqgrid,.panel,.container-fluid,select,input,button,textarea,.modal,.collapse')) ||
      evaluation&&r.target.closest?.('.table-xspj,.question,.pj-item,.pjzb-item,[data-evaluation-question]')||
      rootPage.dataset.nybiz==='week'&&r.target.matches('div,section,li,a,label')&&
      (r.target.querySelector('table')||r.target.matches('[role=tab],.active,label.btn')))))schedule()
  })
  document.addEventListener('click',e=>{
    if(rootPage.dataset.nybiz==='evaluate'&&e.target.closest?.('.jxb-body,.table-xspj,.xspj-body'))schedule()
    if(rootPage.dataset.nybiz==='week'&&e.target.closest?.('[role=tab],a,button,.nav-tabs li'))schedule()
  },true)
  observer.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['hidden','disabled','class','style','aria-selected','aria-hidden','checked','aria-disabled','name','value','aria-label']})
  document.addEventListener('change',schedule,true)
  document.addEventListener('reset',schedule,true)
  document.addEventListener('input',e=>{if(e.target.matches?.('input,textarea,select'))schedule()},true)
  window.addEventListener('load',schedule,{once:true})
  return {refresh}
}
