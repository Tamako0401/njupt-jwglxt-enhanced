import {createApp,h,ref,shallowRef,computed,onBeforeUnmount,watch} from 'vue'
import {MiuixButton as Button} from 'miuix-vue'
import theme from 'miuix-vue/style.css'
import businessCSS from './business.css'
import panelCSS from './panel.css'
import studyCSS from './study-view.css'
import {icon} from './panel.js'
import {homepage} from './site.js'

const clean=value=>String(value==null?'':value).replace(/<br\s*\/?>/gi,' ').replace(/<[^>]+>/g,' ').replace(/&nbsp;/gi,' ').replace(/\s+/g,' ').trim()
const num=value=>{const m=String(value??'').match(/-?\d+(?:\.\d+)?/);return m?parseFloat(m[0]):0}
const round1=n=>Math.round(n*10)/10
const win=()=>typeof unsafeWindow!=='undefined'?unsafeWindow:window
const SPECIAL_KINDS={qtkcxfyq:'other',djksxx:'examCert',zgzsxx:'cert'}
export function readStudentInfo(doc=document){
  const result={}
  for(const label of doc.querySelectorAll('#innerContainer label.control-label')){
    const key=clean(label.textContent).replace(/[：:]$/,'')
    if(!['学号','姓名','年级','学院','专业','班级'].includes(key))continue
    const value=clean(label.parentElement?.querySelector('.form-control-static')?.textContent)
    if(value)result[key]=value
  }
  return result
}

const XDZT_STATUS={
  '1':'在修','2':'未过','3':'未修','4':'已修','21':'已修',
  '5':'校内被替代课程','6':'校内课程替代','7':'校内课程替代节点',
  '8':'校外课程替代','9':'校内被认定课程','10':'学业预警不审核课程'
}
function statusFromXdzt(code,title=''){
  const c=String(code||'').trim()
  if(c==='10')return {label:'不审核',full:'学业预警不审核课程',tone:'extra',code:c}
  if(c==='21')return {label:'已修',full:title||'已修',tone:'done',code:c}
  if(c==='1')return {label:'在修',full:'在修',tone:'doing',code:c}
  if(c==='2')return {label:/在修/.test(title)?'未过在修':'未过',full:title||'未过',tone:'fail',code:c}
  if(c==='3')return {label:'未修',full:'未修',tone:'todo',code:c}
  if(c==='4')return {label:'已修',full:'已修',tone:'done',code:c}
  if(['5','6','7','8','9'].includes(c)){
    const label=c==='9'?'被认定':c==='8'?'校外认定':c==='6'?'替代课':'被替代'
    return {label,full:title||XDZT_STATUS[c]||label,tone:'replace',code:c}
  }
  return null
}

function statusInfo(title='',xdzt=''){
  const t=clean(title)
  if(/未通过且在修|未过且在修/.test(t))return {label:'未过在修',full:t,tone:'fail',code:xdzt}
  const byCode=statusFromXdzt(xdzt,t)
  if(byCode&&byCode.tone!=='plain')return byCode
  if(/学业预警不审核|不审核课程/.test(t))return {label:'不审核',full:t,tone:'extra',code:xdzt||'10'}
  if(/替代节点|认定/.test(t)&&!/替代课程/.test(t))return {label:'认定/替代',full:t,tone:'replace',code:xdzt}
  if(/替代/.test(t))return {label:/校内课程替代$/.test(t)?'替代课':/替代$/.test(t)&&!/被替代/.test(t)?'替代课':'被替代',full:t,tone:'replace',code:xdzt}
  if(/在修/.test(t))return {label:'在修',full:t,tone:'doing',code:xdzt}
  if(/未修/.test(t))return {label:'未修',full:t,tone:'todo',code:xdzt}
  if(/未过|不及格/.test(t))return {label:'未过',full:t,tone:'fail',code:xdzt}
  if(/已修|已通过/.test(t))return {label:'已修',full:t,tone:'done',code:xdzt}
  return {label:t||'—',full:t,tone:'plain',code:xdzt}
}

function readCourseRow(row){
  const tds=[...row.cells]
  if(tds.length<4||!row.querySelector('td[name=kcmc]')&&!row.querySelector('a[onclick*="showKcxx"]'))return null
  const xfTd=tds.find(td=>td.getAttribute('name')==='xf')
  const xdzt=xfTd?.getAttribute('xdzt')||row.getAttribute('xdzt')||''
  const iconEl=tds[0].querySelector('[title],[data-original-title]')
  const status=statusInfo(iconEl?.title||iconEl?.dataset.originalTitle,xdzt)
  const nameTd=tds.find(td=>td.getAttribute('name')==='kcmc')
  const name=clean(nameTd?.textContent)
  const codeLink=tds.flatMap(td=>[...td.querySelectorAll('a')]).find(a=>/showKcxx/.test(a.getAttribute('onclick')||''))
  const code=clean(codeLink?.textContent||tds[1]?.textContent||row.getAttribute('kch_id'))
  if(!code&&(!name||name==='按教学执行计划执行'))return null
  const table=row.closest('table')
  const heads=[...table?.querySelectorAll('thead th')||[]].map(th=>clean(th.textContent))
  const byHead=label=>{const i=heads.indexOf(label);return i>=0?clean(tds[i]?.textContent):''}
  const byName=n=>clean(tds.find(td=>td.getAttribute('name')===n)?.textContent)
  const detailBtn=tds[0].querySelector('[onclick],button,a')
  return {
    key:row.sectionRowIndex,code,name,xdzt,
    type:byName('kcxzmc')||byHead('课程性质')||byHead('课程类型'),score:byHead('最高成绩'),gpa:byHead('绩点'),
    plan:byName('jhxf')||byHead('计划学分'),earned:clean(xfTd?.textContent)||byHead('获得学分'),
    year:byHead('建议修读学年'),term:byHead('学期')||byHead('建议修读学期'),
    degree:byHead('学位课'),status,detailBtn,courseBtn:codeLink,
    scoreTerm:[byHead('成绩学年'),byHead('成绩学期')].filter(Boolean).join(' · ')
  }
}

function directChildren(el,tag){
  return Array.prototype.filter.call(el?.children||[],c=>!tag||c.tagName===tag)
}

function readKvRows(moreCon){
  if(!moreCon)return []
  const rows=[]
  for(const tr of moreCon.querySelectorAll('tbody tr')){
    const cells=[...tr.cells].map(td=>clean(td.textContent))
    if(cells.length&&cells.some(Boolean))rows.push({key:cells[0],value:cells[1]||'',cells})
  }
  return rows
}

function readLi(li){
  const titleDiv=directChildren(li).find(c=>c.classList?.contains('title'))||li.querySelector(':scope > .title')||li
  const p=directChildren(titleDiv).find(c=>c.tagName==='P')||titleDiv.querySelector('p.title1')||titleDiv
  const text=clean(p.textContent)
  const rawReq=p.getAttribute('yqzdxf')
  const rawGot=p.getAttribute('yxxf')
  const hasCredits=!!clean(rawReq)||!!clean(rawGot)||/要求学分\s*[:：]\s*\d/.test(text)
  const req=clean(rawReq)?num(rawReq):num(text.match(/要求学分\s*[:：]\s*([\d.]+)/)?.[1])
  const got=clean(rawGot)?num(rawGot):num(text.match(/获得学分\s*[:：]\s*([\d.]+)/)?.[1])
  const pClone=p.cloneNode(true)
  pClone.querySelectorAll('span,font,a,br').forEach(n=>n.remove())
  const [heading,...requirements]=clean(pClone.textContent).split(/(?=要求门次|要求学时|最低门数)/)
  let label=heading.split(/要求学分/)[0].trim()
  if(!label)label=clean(titleDiv.getAttribute('data-content'))||clean(p.textContent).split(/要求学分/)[0].trim()||'培养节点'
  const attrRel=clean(li.getAttribute('xfyqzjdgx')||li.getAttribute('并且')||'')
  const relText=[...p.querySelectorAll('span.zt1,span')].map(s=>clean(s.textContent)).find(t=>/^并且$|或者/.test(t))||''
  const relMap={'0':'或者','1':'并且','2':'或者2','3':'或者3','4':'或者4'}
  const rel=relText||relMap[attrRel]||''
  const xfzt=[...titleDiv.querySelectorAll('i,span,[title]')].map(el=>clean(el.title||el.dataset.originalTitle)).find(t=>/学分|学时|节点/.test(t)&&/已满|未满|超出|未过/.test(t))||''
  const moreA=titleDiv.querySelector('a.more')||li.querySelector(':scope > div a.more')
  const moreText=clean(moreA?.textContent||'')
  const moreCon=directChildren(li).find(c=>c.classList?.contains('more_con'))||li.querySelector(':scope > .more_con')
  const courseRows=moreCon?[...moreCon.querySelectorAll('tbody tr')].map(readCourseRow).filter(Boolean):[]
  const id=titleDiv.getAttribute('xfyqjd_id')||li.getAttribute('xfyqjd_id')||li.id.replace(/^li/,'')||label
  const kind=SPECIAL_KINDS[id]||''
  const extraRows=kind==='examCert'||kind==='cert'?readKvRows(moreCon):[]
  const subUl=directChildren(li).find(c=>c.tagName==='UL')
  const children=subUl?directChildren(subUl,'LI').map(readLi).filter(Boolean):[]
  const isSpecial=!!kind
  const tone=isSpecial?'plain':/未满|未过/.test(xfzt)?'warn':/超出/.test(xfzt)?'extra':/已满/.test(xfzt)||(req>0&&got>=req)?'ok':(got>0||courseRows.length)?'part':'plain'
  return {
    id,label,req,got,hasCredits,missing:Math.max(0,round1(req-got)),xfzt,tone,rel,moreText,
    requirements:requirements.join(' · '),replacement:titleDiv.querySelector('[onclick*="showKctdxx"]'),
    courses:courseRows,kind,extraRows,children,hasChildren:children.length>0
  }
}

function readTree(){
  const root=document.querySelector('#bodyContainer ul.treeview')
  return directChildren(root,'LI').map(readLi)
}

// The school replaces the entire tree when opening its grid. Build both views
// from the same rows so that status links and distinct course attempts survive.
function flattenTree(nodes){
  const courses=[],certs=[]
  function visit(node,path){
    const next=path.concat(node.label)
    if(node.extraRows.length)certs.push({label:node.label,rows:node.extraRows})
    for(const row of node.courses)courses.push({...row,path:next.join(' › '),key:node.id+'-'+row.key})
    for(const child of node.children)visit(child,next)
  }
  for(const node of nodes){
    if(!node.hasCredits&&node.hasChildren&&!node.courses.length){
      for(const child of node.children)visit(child,[])
    }else visit(node,[])
  }
  return {courses,certs}
}

function recordTable(rows){
  return h('div',{class:'study-table-scroll'},h('table',{class:'study-table compact-table'},[
    h('thead',h('tr',[h('th','项目名称'),h('th','成绩 / 获得情况')])),
    h('tbody',rows.map((row,i)=>h('tr',{key:i},[h('td',{class:'name'},row.key),h('td',row.value||'—')])))
  ]))
}

function courseTable(courses,list=false){
  const columns=['状态','课程号','课程名称','性质','最高成绩','绩点','计划 / 已获学分','建议修读','成绩学期']
  if(list)columns.push('所属模块')
  return h('div',{class:'study-table-scroll'},h('table',{class:'study-table'},[
    h('thead',h('tr',columns.map(t=>h('th',{key:t},t)))),
    h('tbody',courses.map(c=>{
      const badge={class:'status-badge tone-'+c.status.tone,title:c.status.full}
      const detail=c.detailBtn?.isConnected?c.detailBtn:null
      return h('tr',{key:c.key},[
        h('td',detail?h('button',{...badge,type:'button',onClick:()=>detail.click()},c.status.label):h('span',badge,c.status.label)),
        h('td',c.courseBtn?.isConnected?h('button',{type:'button',class:'code-link',onClick:()=>c.courseBtn.click()},c.code):c.code||'—'),
        h('td',{class:'name'},[c.name,c.degree==='是'?h('span',{class:'degree-tag'},'学位课'):null]),
        h('td',c.type||'—'),h('td',c.score||'—'),h('td',c.gpa||'—'),h('td',`${c.plan||'—'} / ${c.earned||'—'}`),
        h('td',[c.year,c.term].filter(Boolean).join(' · ')||'—'),h('td',c.scoreTerm||'—'),
        list?h('td',{class:'mod-path'},c.path):null
      ])
    }))
  ]))
}

export function mountStudyView({host}){
  const shadow=host.attachShadow({mode:'open'})
  const style=document.createElement('style')
  style.textContent=[theme,panelCSS,businessCSS,studyCSS].join('\n')
  const mount=document.createElement('div')
  mount.className='desktop app study-page'
  shadow.append(style,mount)
  const student=shallowRef(readStudentInfo()),tree=shallowRef([])
  const tab=ref('tree'),original=ref(false),openNodes=ref(new Set()),openCourses=ref(new Set())
  const statusFilter=ref('all'),typeFilter=ref('全部'),yearFilter=ref('全部'),termFilter=ref('全部'),keyword=ref('')
  const records=computed(()=>flattenTree(tree.value))
  const listCourses=computed(()=>records.value.courses)
  const examCerts=computed(()=>records.value.certs)
  const modules=computed(()=>tree.value.flatMap(n=>n.kind?[]:n.hasCredits?[n]:n.children.filter(c=>c.hasCredits&&!c.kind)))
  function sync(){
    const next=readTree()
    if(!next.length)return
    if(!tree.value.length)openNodes.value=new Set(next.flatMap(n=>[n.id,...n.children.map(c=>c.id)]))
    tree.value=next
    student.value=readStudentInfo()
  }
  sync()
  let timer=0
  const observer=new MutationObserver(()=>{
    clearTimeout(timer)
    timer=setTimeout(sync,80)
  })
  observer.observe(document.querySelector('#bodyContainer'),{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['title','yxxf','yqzdxf','xdzt']})
  function switchTab(next){
    if(next==='tree'&&!document.querySelector('ul.treeview'))document.querySelector('#treeParticulars a')?.click()
    original.value=false
    delete document.documentElement.dataset.nyShowGrid
    tab.value=next
    sync()
  }
  function showOriginal(){
    if(original.value)return switchTab('tree')
    original.value=true
    document.documentElement.dataset.nyShowGrid='1'
  }
  let chart=null
  function disposeChart(){
    chartSize.disconnect()
    chart?.dispose()
    chart=null
  }
  const chartSize=new ResizeObserver(()=>chart?.resize())
  function renderChart(){
    const el=shadow.querySelector('.study-chart')
    if(!el||!win().echarts?.init)return
    const groups=modules.value
    const css=getComputedStyle(host)
    const color=v=>css.getPropertyValue('--ny-'+v).trim()
    try{
      if(!chart){chart=win().echarts.init(el);chartSize.observe(el)}
      chart.setOption({
        animation:false,backgroundColor:'transparent',
        tooltip:{trigger:'axis',renderMode:'richText',axisPointer:{type:'shadow'}},
        legend:{top:0,itemWidth:14,itemHeight:9,textStyle:{color:color('body')}},
        grid:{left:4,right:18,top:36,bottom:4,containLabel:true},
        yAxis:{type:'category',inverse:true,data:groups.map(g=>g.label),axisTick:{show:false},axisLine:{show:false},axisLabel:{interval:0,color:color('sub'),fontSize:11}},
        xAxis:{type:'value',axisLabel:{color:color('sub')},splitLine:{lineStyle:{color:color('line')}}},
        series:[['要求学分','req','outline'],['获得学分','got','blue']].map(([name,key,tone])=>({
          name,type:'bar',barMaxWidth:16,itemStyle:{color:color(tone),borderRadius:[0,5,5,0]},data:groups.map(g=>g[key])
        }))
      },true)
    }catch{disposeChart();el.parentElement.hidden=true}
  }
  watch(modules,renderChart,{flush:'post'})
  const themeQuery=matchMedia('screen and (prefers-color-scheme: dark)')
  const onThemeChange=()=>{if(tab.value==='table')renderChart()}
  themeQuery.addEventListener('change',onThemeChange)

  function toggleNode(id){
    const next=new Set(openNodes.value)
    if(next.has(id))next.delete(id);else next.add(id)
    openNodes.value=next
  }
  function toggleCourses(node){
    const next=new Set(openCourses.value)
    if(next.has(node.id))next.delete(node.id);else next.add(node.id)
    openCourses.value=next
  }
  function setAll(open){
    const keys=new Set(),courseKeys=new Set()
    const walk=list=>{for(const n of list){if(n.hasChildren)keys.add(n.id);if(n.courses.length||n.extraRows.length)courseKeys.add(n.id);walk(n.children)}}
    if(open){walk(tree.value);openCourses.value=courseKeys}else openCourses.value=new Set()
    openNodes.value=open?keys:new Set()
  }

  function renderNodes(nodes,depth=0){
    return h('div',{class:['study-tree-nodes',{'is-nested':depth>0}],key:'d'+depth+'-'+nodes.length},nodes.map(node=>{
      const expanded=openNodes.value.has(node.id)
      const coursesOpen=openCourses.value.has(node.id)
      const pct=node.req>0?Math.min(100,Math.round(node.got/node.req*100)):0
      const canExpandCourses=node.courses.length>0||node.extraRows.length>0
      const moreLabel=node.moreText&&/\d/.test(node.moreText)?node.moreText.replace(/\s+/g,' '):(node.extraRows.length?`${node.extraRows.length} 项记录`:`${node.courses.length} 门课程`)
      return h('div',{class:['study-node-box',`tone-${node.tone}`,{'is-special':!!node.kind}],key:node.id},[
        h('div',{class:'node-row'},[
          node.hasChildren?h('button',{type:'button',class:'caret','aria-expanded':expanded,'aria-label':(expanded?'收起 ':'展开 ')+node.label,onClick:()=>toggleNode(node.id)},expanded?'▾':'▸'):h('span',{class:'leaf-dot'}),
          h('div',{class:'node-info'},[
            h('div',{class:'node-title'},[
              h('strong',node.label),
              node.rel?h('span',{class:'relation'},node.rel):null,
              node.xfzt?h('span',{class:'xf-state'},node.xfzt):null,
              node.replacement?h('button',{class:'code-link',type:'button',onClick:()=>node.replacement.click()},node.replacement.title||'查看替代信息'):null
            ]),
            node.requirements?h('small',{class:'node-note'},node.requirements):null,
            node.hasCredits?h('div',{class:'node-credits'},[
              h('span',`要求 ${node.req}`),h('b',`已获 ${node.got}`),
              node.missing>0?h('em',`还差 ${node.missing}`):node.got>node.req?h('small',`超出 ${round1(node.got-node.req)}`):node.req>0?h('small','学分达标'):null,
              h('div',{class:'progress-track'},h('i',{style:{width:pct+'%'}}))
            ]):node.kind==='other'?h('small',{class:'node-note'},'培养方案外修读或认定的课程'):node.kind==='examCert'?h('small',{class:'node-note'},'外语、计算机等等级考试成绩'):node.kind==='cert'?h('small',{class:'node-note'},'职业资格证书获取情况'):h('small',{class:'node-note'},node.hasChildren?'包含多个培养子模块':'培养环节')
          ]),
          canExpandCourses?h('button',{type:'button',class:'more-btn','aria-expanded':coursesOpen,onClick:()=>toggleCourses(node)},moreLabel):null
        ]),
        coursesOpen&&canExpandCourses?h('div',{class:'node-course-panel'},node.extraRows.length?recordTable(node.extraRows):courseTable(node.courses)):null,
        expanded&&node.hasChildren?renderNodes(node.children,depth+1):null
      ])
    }))
  }

  const summary=computed(()=>{
    const sum=key=>round1(modules.value.reduce((total,n)=>total+n[key],0))
    const req=sum('req'),got=sum('got')
    const courses=listCourses.value
    const count=(...tones)=>courses.filter(c=>tones.includes(c.status.tone)).length
    return {req,got,missing:Math.max(0,round1(req-got)),done:count('done'),doing:count('doing'),todo:count('todo','fail'),extra:count('replace','extra'),total:courses.length}
  })

  const filtered=computed(()=>{
    const q=keyword.value.trim().toLowerCase()
    return listCourses.value.filter(r=>{
      if(statusFilter.value==='done'&&r.status.tone!=='done')return false
      if(statusFilter.value==='todo'&&!['todo','doing','fail'].includes(r.status.tone))return false
      if(statusFilter.value==='doing'&&r.status.tone!=='doing')return false
      if(typeFilter.value!=='全部'&&r.type!==typeFilter.value)return false
      if(yearFilter.value!=='全部'&&r.year!==yearFilter.value)return false
      if(termFilter.value!=='全部'&&r.term!==termFilter.value)return false
      if(q&&!(r.name+' '+r.code+' '+(r.path||'')+' '+(r.type||'')).toLowerCase().includes(q))return false
      return true
    })
  })
  function selectFilter(field,label,filter){
    const options=['全部',...new Set(listCourses.value.map(r=>r[field]).filter(Boolean).sort())]
    return h('select',{value:filter.value,'aria-label':label+'筛选',onChange:e=>filter.value=e.target.value},options.map(t=>h('option',{key:t,value:t},t==='全部'?'全部'+label:t)))
  }

  const app=createApp({
    setup(){
      onBeforeUnmount(()=>{
        observer.disconnect()
        themeQuery.removeEventListener('change',onThemeChange)
        clearTimeout(timer)
        disposeChart()
      })
      return ()=>{
        const s=summary.value
        const pct=s.req?Math.min(100,Math.round(s.got/s.req*100)):0
        const infoItems=['学号','姓名','年级','学院','专业','班级'].filter(k=>student.value[k]).map(k=>[k,student.value[k]])
        const planTitle=tree.value.find(n=>!n.kind&&n.hasChildren)?.label||''
        return h('div',{class:'study-workspace'},[
          h('div',{class:'study-head'},[
            h('div',{class:'study-title'},[h('h1',[icon('score',24),'学生学业情况']),
              h('div',{class:'tab-actions'},[window===window.top?h('a',{href:homepage},'教务首页'):null,h(Button,{onClick:showOriginal},()=>original.value?'返回学业视图':'查看原页面')])]),
            h('p',planTitle||`${student.value['专业']||''}${student.value['年级']?` · ${student.value['年级']} 级`:''}`)
          ]),
          original.value?null:!tree.value.length?h('p',{class:'study-empty'},document.querySelector('#isHaveJxzxjh')?.value==='false'?'暂无培养方案':'等待学校加载培养方案，可点击「查看原页面」检查加载情况。'):[
          infoItems.length?h('div',{class:'study-info-card'},infoItems.map(([k,v])=>h('div',{class:'info-item',key:k},[h('small',k),h('b',v)]))):null,
          h('div',{class:'study-summary-grid'},[
            h('div',{class:'sum-card primary-sum'},[
              h('small',s.req?'培养方案学分进度':'培养方案获得学分'),
              h('div',{class:'sum-numbers'},[h('b',String(s.got)),h('span',s.req?`/ ${s.req} 学分`:'学分')]),
              s.req?h('div',{class:'big-progress'},h('i',{style:{width:pct+'%'}})):null,
              h('div',{class:'sum-foot'},s.req?[
                h('span',`总学分进度 ${pct}%`),
                h('em',s.missing>0?`未获得 ${s.missing} 学分`:'总量已达要求')
              ]:[h('span','来自培养树节点汇总')])
            ]),
            h('div',{class:'sum-card'},[h('small','已通过课程'),h('b',{class:'num-ok'},s.done+' 门'),h('span',`共 ${s.total} 门课程${s.extra?`，含 ${s.extra} 门替代或不审核课程`:''}`)]),
            h('div',{class:'sum-card'},[h('small','在修课程'),h('b',{class:'num-blue'},s.doing+' 门'),h('span','按原站修读状态统计')]),
            h('div',{class:'sum-card'},[h('small','未修 / 未过'),h('b',{class:s.todo?'num-warn':'num-ok'},s.todo+' 门'),h('span','含可选课程')])
          ]),
          h('div',{class:'study-tabs-row'},[
            h('div',{class:'seg'},[
              h('button',{type:'button','aria-pressed':tab.value==='tree',onClick:()=>switchTab('tree')},'培养方案树'),
              h('button',{type:'button','aria-pressed':tab.value==='table',onClick:()=>switchTab('table')},`课程明细${listCourses.value.length?` (${listCourses.value.length})`:''}`)
            ]),
            tab.value==='tree'?h('div',{class:'tab-actions'},[
              h(Button,{onClick:()=>setAll(true)},()=>'全部展开'),
              h(Button,{onClick:()=>setAll(false)},()=>'全部收起')
            ]):null
          ]),
          tab.value==='tree'?h('div',{class:'study-panel'},[
            h('div',{class:'study-legend'},[
              h('span',[h('i',{class:'dot ok'}),'学分已满 / 已修']),h('span',[h('i',{class:'dot part'}),'部分完成 / 在修']),
              h('span',[h('i',{class:'dot warn'}),'学分未满 / 未过']),h('span',{class:'hint'},'点击课程号查看课程详情，点击状态查看修读记录')
            ]),
            tree.value.length?h('div',{class:'study-tree'},renderNodes(tree.value)):h('p',{class:'study-empty'},'正在加载培养方案树…')
          ]):h('div',{class:'study-list-view'},[
            win().echarts?.init&&modules.value.length?h('div',{class:'study-chart-card'},[h('h3','各培养模块学分对比'),h('div',{class:'study-chart',style:{height:Math.max(240,modules.value.length*56+56)+'px'},onVnodeMounted:renderChart,onVnodeBeforeUnmount:disposeChart})]):null,
            h('div',{class:'study-panel'},[
              h('div',{class:'study-filter-bar'},[
                h('div',{class:'seg small-seg'},[
                  h('button',{type:'button','aria-pressed':statusFilter.value==='all',onClick:()=>statusFilter.value='all'},'全部'),
                  h('button',{type:'button','aria-pressed':statusFilter.value==='done',onClick:()=>statusFilter.value='done'},'已通过'),
                  h('button',{type:'button','aria-pressed':statusFilter.value==='todo',onClick:()=>statusFilter.value='todo'},'未完成'),
                  h('button',{type:'button','aria-pressed':statusFilter.value==='doing',onClick:()=>statusFilter.value='doing'},'在修')
                ]),
                selectFilter('type','课程性质',typeFilter),selectFilter('year','建议学年',yearFilter),selectFilter('term','建议学期',termFilter),
                h('input',{type:'search','aria-label':'搜索课程、课程号或模块',placeholder:'搜索课程、课程号或模块',value:keyword.value,onInput:e=>keyword.value=e.target.value}),
                h('span',{class:'count'},`${filtered.value.length} 门`)
              ]),
              courseTable(filtered.value,true),
              !filtered.value.length?h('p',{class:'study-empty'},listCourses.value.length?'没有符合筛选条件的课程':'暂无课程明细'):null
            ]),
            examCerts.value.length?h('div',{class:'study-panel study-cert-panel'},[
              h('h3',{class:'cert-title'},'等级考试与证书'),
              ...examCerts.value.map(g=>h('div',{key:g.label,class:'cert-group'},[h('h4',g.label),recordTable(g.rows)]))
            ]):null
          ])
          ]
        ])
      }
    }
  })
  app.mount(mount)
}
