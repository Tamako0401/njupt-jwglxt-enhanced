import {createApp,h,ref,shallowRef,onBeforeUnmount} from 'vue'
import {MiuixButton as Button} from 'miuix-vue'
import theme from 'miuix-vue/style.css'
import businessCSS from './business.css'
import panelCSS from './panel.css'
import calendarCSS from './calendar.css'
import examCSS from './exam-view.css'
import {courseStyle} from './periods.js'
import {icon} from './panel.js'
import {homepage} from './site.js'

const clean=value=>String(value==null?'':value).replace(/\s+/g,' ').trim()
const weekNames=['周一','周二','周三','周四','周五','周六','周日']
const monthNames=['一月','二月','三月','四月','五月','六月','七月','八月','九月','十月','十一月','十二月']
const pad=n=>String(n).padStart(2,'0')
const beijingNow=()=>new Date(Date.now()+8*3600000).toISOString().slice(0,16)
const todayISO=()=>beijingNow().slice(0,10)
const weekdayIndex=iso=>{const [y,m,d]=iso.split('-').map(Number);return (new Date(Date.UTC(y,m-1,d)).getUTCDay()+6)%7}
const byTime=(a,b)=>(a.time.iso||'~').localeCompare(b.time.iso||'~')||(a.time.start||'~').localeCompare(b.time.start||'~')

export function parseExamTime(raw){
  const text=clean(raw)
  if(!text)return null
  const normalized=text.replace(/[./年]/g,'-').replace(/月/g,'-').replace(/日/g,'').replace(/：/g,':')
  const m=normalized.match(/(\d{4})-(\d{1,2})-(\d{1,2})/)
  if(!m)return null
  const year=+m[1],month=+m[2],day=+m[3]
  const date=new Date(Date.UTC(year,month-1,day))
  if(date.getUTCFullYear()!==year||date.getUTCMonth()!==month-1||date.getUTCDate()!==day)return null
  const after=normalized.slice(m.index+m[0].length)
  const clocks=[...after.matchAll(/(\d{1,2}):(\d{2})/g)].map(x=>`${pad(+x[1])}:${x[2]}`).filter(t=>+t.slice(0,2)<24&&+t.slice(3)<60)
  return {iso:`${year}-${pad(month)}-${pad(day)}`,start:clocks[0]||'',end:clocks[1]||'',text}
}

function readCell(row,cols,key){
  const td=row.querySelector(`td[aria-describedby="tabGrid_${key}"]`)||row.cells[cols.indexOf(key)]
  return clean(td?.textContent)
}

function readTermLabel(){
  const labelOf=id=>{
    const s=document.querySelector(id)
    const opt=s?.selectedOptions?.[0]
    return clean(opt?.textContent)
  }
  const year=labelOf('#cx_xnm'),term=labelOf('#cx_xqm')
  if(!year)return ''
  return `${year} 学年${term?` · 第 ${term} 学期`:''}`
}

function readExamRows(){
  const table=document.getElementById('tabGrid')
  const grid=table?.closest('.ui-jqgrid')
  const cols=[...grid?.querySelectorAll('.ui-jqgrid-htable th')||[]].map(th=>th.id.replace(/^tabGrid_/,''))
  const items=[]
  for(const row of table?.querySelectorAll('tbody tr.jqgrow')||[]){
    if(row.style.display==='none'||row.hidden)continue
    const field=k=>readCell(row,cols,k)
    const title=field('kcmc')
    if(!title)continue
    const raw=field('kssj'),date=field('ksrq')
    const time=parseExamTime(raw)||parseExamTime(`${date} ${raw}`)||{iso:'',start:'',end:'',text:raw||date||'时间待定'}
    items.push({id:[row.id||items.length,title,time.text].join('|'),row,title,time,
      room:field('cdmc'),campus:field('cdxqmc')||field('xqmc'),code:field('kch'),examName:field('ksmc'),
      method:field('khfs')||field('ksfs'),methodText:field('ksfs'),seat:field('zwh'),remark:field('ksbz')||field('bzxx'),
      retake:field('cxbj'),dept:field('kkxy'),klass:field('jxbmc')})
  }
  const pager=grid?.querySelector('.ui-jqgrid-pager')
  const pageInfo=clean(pager?.querySelector('.ui-paging-info')?.textContent)
  const size=pager?.querySelector('select.ui-pg-selbox')
  const page=Number(pager?.querySelector('.ui-pg-input')?.value)||1
  const total=Number(pageInfo.replace(/[,，]/g,'').match(/共(?:计)?\s*(\d+)\s*条/)?.[1])
  const multiple=total>items.length||!!pager?.querySelector('[id^="next_"].ui-pg-button:not(.ui-state-disabled),[id^="prev_"].ui-pg-button:not(.ui-state-disabled)')
  return {table,pager,size,page,items:items.sort(byTime),pageInfo,multiple}
}

function renderPager({pager,pageInfo,page,multiple}){
  if(!multiple||!pager)return null
  function control(key,label){
    const native=pager.querySelector(`[id^="${key}_"],.ui-pg-${key},[title="${label}"]`)
    if(!native)return null
    return h('button',{type:'button',disabled:native.matches('.ui-state-disabled,.disabled,[disabled],[aria-disabled=true]'),onClick:()=>native.click()},label)
  }
  return h('div',{class:'exam-pager-row'},[
    control('first','首页'),control('prev','上一页'),h('span',pageInfo||`第 ${page} 页`),control('next','下一页'),control('last','末页')
  ])
}

export function mountExamView({host}){
  const shadow=host.attachShadow({mode:'open'})
  const style=document.createElement('style')
  style.textContent=theme+'\n'+panelCSS+'\n'+businessCSS+'\n'+calendarCSS+'\n'+examCSS
  const mount=document.createElement('div')
  mount.className='desktop app exam-page'
  shadow.append(style,mount)

  const mobile=matchMedia('(max-width: 720px)')
  let saved=''
  try{saved=localStorage.getItem('ny-exam-view')||''}catch{}
  const view=ref(['calendar','timeline','table'].includes(saved)?saved:(mobile.matches?'timeline':'calendar'))
  const month=ref('')
  const expanded=ref('')
  const query=ref('')
  const data=shallowRef(readExamRows())
  const showOriginal=ref(false)
  const termLabel=ref(readTermLabel())
  const now=ref(beijingNow())
  const clock=setInterval(()=>{now.value=beijingNow()},30000)
  const autoSized=new WeakSet()
  let timer=0
  function refresh(){
    const next=readExamRows()
    data.value=next
    termLabel.value=readTermLabel()
    now.value=beijingNow()
    if(!next.items.find(i=>i.id===expanded.value))expanded.value=''
    // Use the grid's own page-size control once when the first result is split.
    const size=next.size
    if(!showOriginal.value&&next.multiple&&next.page===1&&size&&!size.disabled&&!autoSized.has(size)&&next.items.length){
      const choice=[...size.options].filter(o=>!o.disabled&&+o.value>+size.value&&+o.value<=500).at(-1)
      if(choice){
        autoSized.add(size)
        size.value=choice.value
        size.dispatchEvent(new Event('change',{bubbles:true}))
      }
    }
  }
  function setView(next){
    view.value=next
    try{localStorage.setItem('ny-exam-view',next)}catch{}
  }
  function showOriginalBlock(row){
    showOriginal.value=!showOriginal.value
    document.documentElement.dataset.nyShowGrid=showOriginal.value?'1':'0'
    if(showOriginal.value)requestAnimationFrame(()=>{
      if(row?.isConnected)row.scrollIntoView({block:'center',inline:'nearest'})
      window.dispatchEvent(new Event('resize'))
    })
  }
  const observer=new MutationObserver(records=>{
    if(!records.some(r=>{
      const el=r.target.nodeType===1?r.target:r.target.parentElement
      return el?.closest('#gbox_tabGrid,#tabGrid,#pager')||[...r.addedNodes].some(n=>n.matches?.('#gbox_tabGrid,#tabGrid')||n.querySelector?.('#tabGrid'))
    }))return
    clearTimeout(timer)
    timer=setTimeout(refresh,70)
  })
  observer.observe(document.getElementById('bodyContainer'),{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['aria-selected','hidden','style']})

  function renderDetail(item){
    if(expanded.value!==item.id)return null
    const hasCheckbox=!!item.row?.querySelector?.('input[type=checkbox]')
    const checked=!!item.row?.querySelector?.('input[type=checkbox]:checked')||item.row?.getAttribute?.('aria-selected')==='true'
    const rows=[
      ['考试时间',item.time.text],['考试地点',[item.room,item.campus].filter(Boolean).join(' · ')],
      ['座位号',item.seat],['考核方式',item.method],['考试方式',item.methodText&&item.methodText!==item.method?item.methodText:''],
      ['考试名称',item.examName],['课程代码',item.code],['重修标记',item.retake],
      ['开课学院',item.dept],['教学班',item.klass],['备注',item.remark]
    ].filter(([,v])=>v)
    return h('div',{class:'exam-detail',style:courseStyle(item.title)},[
      h('h3',item.title),
      h('div',{class:'exam-detail-grid'},rows.map(([k,v])=>h('div',{key:k},[h('span',k),h('b',v)]))),
      h('div',{class:'exam-detail-actions'},[
        hasCheckbox?h('button',{type:'button',onClick:()=>{item.row.querySelector('input[type=checkbox]').click();refresh()}},checked?'取消原表勾选':'在原表勾选此场'):null,
        h('button',{type:'button',onClick:()=>showOriginalBlock(item.row)},'在原表中查看'),
        h('button',{type:'button',onClick:()=>{expanded.value=''}},'收起')
      ])
    ])
  }

  function renderCourseCard(item){
    const isOpen=expanded.value===item.id
    return h('button',{
      type:'button',class:['course','exam-card'],'aria-expanded':isOpen,
      style:courseStyle(item.title),key:item.id,onClick:()=>{expanded.value=isOpen?'':item.id}
    },[
      h('span',{class:'duration'},item.time.start?(item.time.start+(item.time.end?' – '+item.time.end:'')):'时间待定'),
      h('b',item.title),
      item.room?h('span',{class:'location'},item.room+(item.campus?' · '+item.campus:'')):null,
      item.examName?h('span',{class:'weeks'},item.examName):null
    ])
  }

  function renderCalendar(items){
    const allMonths=[...new Set(items.filter(i=>i.time.iso).map(i=>i.time.iso.slice(0,7)))].sort()
    const undated=items.filter(i=>!i.time.iso)
    if(!allMonths.length)return renderTimeline(items)
    const current=todayISO().slice(0,7)
    const ym=allMonths.includes(month.value)?month.value:allMonths.includes(current)?current:allMonths[0]
    const [y,m]=ym.split('-').map(Number)
    const daysInMonth=new Date(Date.UTC(y,m,0)).getUTCDate()
    const offset=weekdayIndex(`${ym}-01`)
    const monthItems=items.filter(i=>i.time.iso.slice(0,7)===ym)
    const byDay=new Map()
    for(const item of monthItems){
      if(!byDay.has(item.time.iso))byDay.set(item.time.iso,[])
      byDay.get(item.time.iso).push(item)
    }
    const rowsCount=Math.ceil((offset+daysInMonth)/7)
    const cells=[]
    for(let i=0;i<rowsCount*7;i++){
      const day=i-offset+1
      cells.push(day>=1&&day<=daysInMonth?`${y}-${pad(m)}-${pad(day)}`:null)
    }
    const today=todayISO()
    const monthIndex=allMonths.indexOf(ym)
    const canPrev=allMonths.length>1&&monthIndex>0
    const canNext=allMonths.length>1&&monthIndex>=0&&monthIndex<allMonths.length-1
    const selectedItem=monthItems.find(i=>i.id===expanded.value)
    return h('div',{class:'exam-cal-wrap'},[
      h('div',{class:'exam-cal-head'},[
        h('div',{class:'month-stepper'},[
          h('button',{type:'button','aria-label':'上一个有考试的月份',disabled:allMonths.length<=1||!canPrev,onClick:()=>{if(canPrev)month.value=allMonths[monthIndex-1]}},'‹'),
          h('strong',`${y} 年 ${monthNames[m-1]}`),
          h('button',{type:'button','aria-label':'下一个有考试的月份',disabled:allMonths.length<=1||!canNext,onClick:()=>{if(canNext)month.value=allMonths[monthIndex+1]}},'›')
        ]),
        allMonths.length>1?h('div',{class:'month-pills'},allMonths.map(k=>h('button',{type:'button',key:k,'aria-pressed':k===ym,onClick:()=>{month.value=k}},k))):null,
        h('span',{class:'month-count'},`本月 ${monthItems.length} 场`)
      ]),
      selectedItem?renderDetail(selectedItem):null,
      h('div',{class:'exam-month-scroll'},[
        h('div',{class:'exam-month-grid'},[
          ...weekNames.map(d=>h('div',{class:'weekday-head',key:d},d)),
          ...cells.map((date,idx)=>{
            if(!date)return h('div',{class:'exam-day blank',key:'b'+idx})
            const list=byDay.get(date)||[]
            const dayNum=Number(date.slice(8))
            return h('div',{class:['exam-day',{'has-exams':!!list.length,'is-today':date===today}],key:date},[
              h('div',{class:'day-top'},[h('span',dayNum+' 日'),date===today?h('em','今天'):list.length?h('small',list.length+' 场'):null]),
              ...list.map(item=>h('button',{
                type:'button',key:item.id,class:'mini-course',style:courseStyle(item.title),'aria-expanded':expanded.value===item.id,
                onClick:()=>{expanded.value=expanded.value===item.id?'':item.id}
              },[
                h('b',(item.time.start||'待定')+(item.time.end?' – '+item.time.end:'')),
                h('span',item.title),
                item.room?h('small',item.room+(item.campus?' · '+item.campus:'')):null
              ])),
            ])
          })
        ])
      ]),
      undated.length?h('div',{class:'undated-block'},[h('h3','时间待定'),undated.map(i=>h('div',{key:i.id},[renderCourseCard(i),renderDetail(i)]))]):null
    ])
  }

  function timeSection(start){
    if(!start)return '时间待定'
    const m=+start.slice(0,2)
    if(m<12)return '上午'
    if(m<18)return '下午'
    return '晚上'
  }

  function renderTimeline(items){
    const dated=items.filter(i=>i.time.iso)
    const undated=items.filter(i=>!i.time.iso)
    const groups=new Map()
    for(const item of dated){
      if(!groups.has(item.time.iso))groups.set(item.time.iso,[])
      groups.get(item.time.iso).push(item)
    }
    const sorted=[...groups.entries()]
    const today=todayISO()
    return h('div',{class:'exam-timeline-wrap'},[
      sorted.length?h('div',{class:'exam-timeline'},sorted.map(([date,list])=>{
        const [y,m,d]=date.split('-').map(Number)
        return h('div',{class:['timeline-group',{past:date<today,today:date===today}],key:date},[
          h('div',{class:'timeline-rail'},[
            h('div',{class:'rail-dot'}),
            h('div',{class:'rail-date'},[h('b',`${m}月${d}日`),h('span',`${y} · ${weekNames[weekdayIndex(date)]}`),date===today?h('em','今天'):null])
          ]),
          h('div',{class:'timeline-body'},['上午','下午','晚上','时间待定'].map(sec=>{
            const sub=list.filter(i=>timeSection(i.time.start)===sec)
            if(!sub.length)return null
            return h('div',{class:'timeline-section',key:sec},[
              h('div',{class:'day-part'},[h('strong',sec)]),
              ...sub.map(item=>h('div',{class:'timeline-item',key:item.id},[renderCourseCard(item),renderDetail(item)]))
            ])
          }))
        ])
      })):null,
      undated.length?h('div',{class:'undated-block'},[h('h3','日期/时间待定'),undated.map(i=>h('div',{key:i.id},[renderCourseCard(i),renderDetail(i)]))]):null
    ])
  }

  const app=createApp({
    setup(){
      onBeforeUnmount(()=>{observer.disconnect();clearTimeout(timer);clearInterval(clock)})
      return ()=>{
        const q=query.value.trim().toLowerCase()
        const all=data.value.items
        const filtered=q?all.filter(i=>(i.title+' '+(i.code||'')+' '+i.room+' '+i.campus+' '+i.examName).toLowerCase().includes(q)):all
        const currentView=view.value
        const upcoming=all.filter(i=>i.time.iso&&`${i.time.iso}T${i.time.end||'24:00'}`>now.value).length
        const total=all.length
        const originalOpen=showOriginal.value
        return h('div',{class:'exam-workspace'},[
          h('div',{class:'exam-head-row'},[
            h('div',{class:'exam-head-text'},[
              h('h1',[icon('cal',24),'考试安排']),
              h('p',{class:'exam-sub'},`${termLabel.value?termLabel.value+' · ':''}${data.value.multiple?'本页':'共'} ${total} 场考试 · ${upcoming} 场未结束${q?` · 筛选后 ${filtered.length} 场`:''}`)
            ]),
            h('div',{class:'exam-top-actions'},[
              window===window.top?h('a',{href:homepage},'教务首页'):null,
              h(Button,{onClick:()=>document.querySelector('#searchForm')?.scrollIntoView({block:'center'})},()=>'查询条件'),
              document.querySelector('#btn_dc')?h(Button,{onClick:()=>document.querySelector('#btn_dc')?.click()},()=>'导出'):null,
              h(Button,{onClick:showOriginalBlock},()=>originalOpen?'收起原表格':'查看原表格')
            ])
          ]),
          originalOpen?h('div',{class:'exam-origin-banner'},[
            h('span','当前显示学校原表格，可直接排序、勾选与分页；收起后回到日历与时间线。')
          ]):h('div',{class:'exam-main-card'},[
            h('div',{class:'exam-controls'},[
              h('div',{class:'exam-controls-left'},[
                h('div',{class:'seg'},[
                  h('button',{type:'button','aria-pressed':currentView==='calendar',onClick:()=>setView('calendar')},'日历'),
                  h('button',{type:'button','aria-pressed':currentView==='timeline',onClick:()=>setView('timeline')},'时间线'),
                  h('button',{type:'button','aria-pressed':currentView==='table',onClick:()=>setView('table')},'列表')
                ]),
                h('input',{class:'exam-keyword',type:'search',placeholder:'筛选课程、考场或考试批次','aria-label':'筛选考试',value:query.value,onInput:e=>query.value=e.target.value})
              ])
            ]),
            !filtered.length?h('div',{class:'exam-empty'},[
              h('strong',q?'没有匹配的考试':'当前查询暂无考试安排'),
              h('span',q?'请调整搜索关键词':'可修改学年、学期或考试名称后重新查询')
            ]):currentView==='table'?
              h('div',{class:'exam-table-wrap'},[h('table',{class:'exam-table'},[
                h('thead',h('tr',['日期','时间','课程名称','考试地点','考核方式','考试名称'].map(t=>h('th',{key:t},t)))),
                h('tbody',filtered.map(item=>[
                  h('tr',{key:item.id,class:expanded.value===item.id?'selected':'',onClick:()=>{expanded.value=expanded.value===item.id?'':item.id}},[
                    h('td',item.time.iso||'待定'),h('td',(item.time.start||'')+(item.time.end?' – '+item.time.end:'')),h('td',{class:'title'},h('button',{type:'button','aria-expanded':expanded.value===item.id},item.title)),
                    h('td',[item.room,item.campus].filter(Boolean).join(' ')||'—'),h('td',item.method||'—'),h('td',item.examName||'—')
                  ]),
                  expanded.value===item.id?h('tr',{key:item.id+'-d',class:'detail-tr'},h('td',{colSpan:6},renderDetail(item))):null
                ]).flat())
              ])]):currentView==='calendar'?renderCalendar(filtered):renderTimeline(filtered),
            renderPager(data.value)
          ])
        ])
      }
    }
  })
  app.mount(mount)
  refresh()
}
