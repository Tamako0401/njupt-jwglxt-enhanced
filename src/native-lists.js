// The university renders the two timetable lists independently, often after
// the original view has been mounted. Project each grid beside its own pager.
import {createApp,h,ref,shallowRef} from 'vue'
import {MiuixCard} from 'miuix-vue'
import theme from 'miuix-vue/style.css'
import listStyle from './native-lists.css'
import {courseColumns,cellText} from './course-list.js'

const clean=n=>String(n?.textContent||'').trim().replace(/\s+/g,' ')
const nonData='.jqgfirstrow,.ui-subgrid,.jqgroup,.footrow,.grouping,[hidden],.hidden,.hide'
const controls='a,button,select,textarea,input:not([type=hidden]),[onclick],[role=button],[contenteditable=true]'
const collator=new Intl.Collator('zh-CN',{numeric:true,sensitivity:'base'})
const shown=el=>el&&el.getClientRects().length>0&&getComputedStyle(el).visibility!=='hidden'
const candidate='table.ui-jqgrid-btable,table.table,table[role=grid],table[id],table:has(thead)'
function describe(table){
  if(!table.isConnected||!shown(table)||table.closest('.modal,.ui-dialog,.ui-pg-table,.ui-jqgrid-htable,.ui-jqgrid-ftable,td,th,.tab-pane:not(.active)'))return null
  const {labels,columns,grid}=courseColumns(table)
  if(!labels)return null
  const fields=columns.filter(c=>c.label&&c.visible)
  const signature=fields.map(f=>f.label).join('')
  if(fields.length<2||!/课程|教学班|上课|学分|周次/.test(signature))return null
  const data=[...table.tBodies].flatMap(b=>[...b.rows]).filter(r=>r!==labels&&!r.matches(nonData)&&r.style.display!=='none')
  const section=table.closest('.ui-jqgrid-view')||table
  const head=grid?.querySelector('.ui-jqgrid-htable')
  const label=clean(grid?.querySelector('.ui-jqgrid-title'))||clean(table.caption)||clean((grid||table).previousElementSibling?.matches('h2,h3,h4,.title,.panel-heading')?(grid||table).previousElementSibling:null)
  const interactive=!!table.querySelector(controls)||!!head?.querySelector(controls)||
    !!grid?.querySelector('.ui-userdata button,.ui-userdata input,.ui-jqgrid-titlebar a,.ui-jqgrid-ftable tr.footrow')||
    !!table.querySelector('tbody td[rowspan],tbody td[colspan]:not([colspan="1"]),.jqgroup,.ui-subgrid,tbody img,.subgrid-cell')||
    !!labels.querySelector('[colspan]:not([colspan="1"])')||!!table.tFoot||
    data.some(r=>r.cells.length!==columns.length)
  const rows=data.map(node=>({node,values:fields.map(f=>cellText(node.cells[f.index]))}))
  return {fields,rows,grid,section,interactive,table,head,label}
}
function mountList(){
  const host=document.createElement('div')
  host.className='ny-output ny-list-host'
  const root=host.attachShadow({mode:'open'})
  const css=document.createElement('style')
  css.textContent=theme+'\n'+listStyle
  const target=document.createElement('div')
  root.append(css,target)
  const current=shallowRef(null),sort=ref(-1),desc=ref(false)
  const app=createApp({render(){
    const list=current.value
    if(!list)return null
    const rows=list.rows.slice(),index=sort.value
    if(index>=0&&index<list.fields.length)rows.sort((a,b)=>collator.compare(a.values[index]||'',b.values[index]||'')*(desc.value?-1:1))
    return h(MiuixCard,{},()=>h('div',{class:'listing'},[
      h('div',{class:'list-heading'},[h('strong',list.title),h('span','本页 '+rows.length+' 条')]),
      list.interactive?null:rows.length?h('div',{class:'scroll',tabindex:0},h('table',{class:'ny-native-data','aria-label':list.title},[
        h('thead',h('tr',list.fields.map((c,i)=>h('th',{scope:'col','aria-sort':index===i?(desc.value?'descending':'ascending'):'none'},[
          h('button',{type:'button',onClick:()=>{desc.value=index===i&&!desc.value;sort.value=i}},[c.label,h('span',index===i?(desc.value?'↓':'↑'):'↕')])
        ])))),
        h('tbody',rows.map(r=>h('tr',{class:r.node.matches('.ui-state-highlight,.selected,[aria-selected=true]')?'chosen':'',
          onClick:()=>r.node.isConnected&&r.node.click(),
          onDblclick:()=>r.node.isConnected&&r.node.dispatchEvent(new MouseEvent('dblclick',{bubbles:true}))
        },r.values.map((value,i)=>h('td',{class:list.fields[i].name||''},value||'—')))))
      ])):h('p','暂无记录')
    ]))
  }})
  app.mount(target)
  return {host,current,app}
}
export function liveLists(){
  const mounted=new Map()
  function reset(){
    for(const state of mounted.values()){
      state.section?.removeAttribute('data-ny-replaced')
      state.anchor?.removeAttribute('data-ny-course-grid')
    }
  }
  function reconcile(enabled,excluded=new Set()){
    const keep=new Set()
    if(enabled){
      let count=0
      const candidates=[...document.querySelectorAll(candidate)]
      for(const table of candidates){
        if(excluded.has(table)||table.querySelector('.kbcontent')||table.matches('.timetable,.timetable1,.kbtable,#kbtable'))continue
        const info=describe(table)
        if(!info)continue
        const anchor=info.grid||table.closest('.ny-table-frame')||table
        if(keep.has(table))continue
        count++
        const state=mounted.get(table)||mountList()
        if(state.host.nextSibling!==anchor)anchor.before(state.host)
        state.anchor=anchor
        state.section=info.section
        // The header and body are siblings on some builds.
        if(info.grid&&info.head&&(!info.section.contains(info.head)||!info.section.contains(table)))info.interactive=true
        info.title=(/^(null|undefined)$/i.test(info.label)?'':info.label)||(/其他|其它|未排/.test(info.grid?.id||'')?'其他课程':count===1?'课程列表':'课程列表 '+count)
        state.current.value=info
        if(!info.interactive)info.section.dataset.nyReplaced=''
        anchor.dataset.nyCourseGrid=info.interactive?'interactive':'read'
        state.host.classList.toggle('ny-list-interactive',info.interactive)
        mounted.set(table,state)
        keep.add(table)
      }
    }
    for(const [table,state] of mounted)if(!keep.has(table)){
      state.app.unmount()
      state.host.remove()
      mounted.delete(table)
    }
    return keep.size
  }
  return {reset,reconcile}
}
