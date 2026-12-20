import css from './table-layout.css'
import {datePickers} from './shell.js'
import {tagRoomFilter} from './room-filter.js'
import roomCSS from './room-filter.css'

// Preserve form controls, event delegation, jqGrid row IDs and multi-row headers.
// Fixed-width grid engines need their own scrolling viewport and column sizing.
const ignored='.ui-jqgrid-htable,.ui-jqgrid-ftable,.timetable,.timetable1,.kbtable,#kbtable'
function heading(cell){
  return cell?.textContent.replace(/\s+/g,' ').trim()||''
}
function columnType(name,cell){
  if(/操作|下载|详情/.test(name) || cell?.querySelector('button,.btn,[role=button]'))return 'action'
  if(/状态|结果|是否|标记|类别|性质/.test(name))return 'state'
  if(/日期|时间|上课周|周次/.test(name))return 'time'
  if(/^(选课|报名|退选|申请|处理)$/.test(name))return 'action'
  if(/序号|编号|排名|成绩|分数|学分|学时|人数|余量|容量|绩点|数量|金额|总分|得分|节次|学年|学期/.test(name))return 'number'
  if(/课程名|名称|项目名|事项|主题|标题/.test(name))return 'title'
  if(/说明|备注|内容|要求|意见|原因|详情/.test(name))return 'description'
  return 'text'
}
function transform(table){
  if(!table.isConnected||table.matches(ignored)||table.closest('.ui-pg-table,'+datePickers))return
  if(table.matches('.table-xspj'))return
  if(table.closest('table#myTab,.sccon:has(table#myTab)'))return
  if(table.querySelector('.selectTH')&&table.closest('#searchForm,.form-horizontal,#azcjy_div,#arqjy_div')){
    tagRoomFilter(table)
    return
  }
  if(table.closest('#xszdConfigModal')||table.matches('#subtab')&&table.closest('.modal'))return
  const grid=table.closest('.ui-jqgrid')
  const split=table.matches('.right_table_head')||table.closest('.right_table_body,.right_table')
  const engine=!!(grid||split||table.matches('.datagrid-btable,.datagrid-htable,.bootstrap-table,.dataTable'))
  const gridHead=grid?.querySelector('.ui-jqgrid-htable')
  const head=gridHead||table
  const labels=head.querySelector('tr.ui-jqgrid-labels')||head.tHead?.rows[head.tHead.rows.length-1]||(head.rows[0]?.querySelector('th')?head.rows[0]:null)
  const headerCells=[...labels?.cells||[]]
  const merged=headerCells.some(cell=>cell.colSpan>1||cell.rowSpan>1)
  const rows=[...table.rows].filter(r=>r!==labels&&!r.closest('thead,tfoot')&&!r.matches('.jqgfirstrow,.jqgroup,.footrow,.ui-subgrid'))
  const first=rows.find(r=>r.cells.length>1)
  const isForm=!labels && !!table.querySelector('textarea,select,input:not([type=hidden],[type=checkbox])')
  const kind=engine?'engine':isForm?'form':!headerCells.length?'plain':'list'
  table.dataset.nyLayout=kind
  if(gridHead)gridHead.dataset.nyLayout='head'
  if(labels)labels.dataset.nyHead=''
  const count=Math.max(headerCells.length,first?.cells.length||0)
  const formats=Array.from({length:count},(_,i)=>columnType(heading(headerCells[i]),first?.cells[i]))
  for(const [i,cell] of headerCells.entries())if(!merged)cell.dataset.nyColumn=formats[i]
  for(const row of rows){
    if(row.cells.length!==count||merged)continue
    for(let i=0;i<count;i++){
      const cell=row.cells[i]
      if(!cell || cell.colSpan>1 || cell.rowSpan>1)continue
      const format=formats[i]
      if(engine && !cell.hasAttribute('title') && !cell.querySelector('input,button,a,select,textarea') && heading(cell))cell.title=heading(cell)
      cell.dataset.nyColumn=format
      if(format==='state'){
        const status=heading(cell)
        cell.dataset.nyStatus=/退回|拒绝|不通过|失败|未通过|无效|取消/.test(status)?'bad':
          /待|审核中|未提交|未完成|未确认/.test(status)?'wait':
          /已通过|成功|已完成|已提交|有效|已选|已确认/.test(status)?'ok':''
      }
    }
  }
  if(engine || table.matches('[hidden],.hidden,.hide') || table.closest('td,th,.table-responsive,.ny-table-frame,.ui-jqgrid,.datagrid,.fixed-table-body') || !rows.length)return
  // Wrap once. Never replace the actual table or any of its fields.
  const area=document.createElement('div')
  area.className='ny-table-frame'
  area.setAttribute('role','region')
  area.setAttribute('aria-label',heading(table.caption)||'表格内容')
  area.tabIndex=0
  table.before(area)
  area.appendChild(table)
}
export function installTableLayout(){
  const sheet=document.createElement('style')
  sheet.textContent=css+'\n'+roomCSS
  document.head.append(sheet)
  document.querySelectorAll('table').forEach(transform)
  let task=0
  const dirty=new Set()
  const observer=new MutationObserver(records=>{
    for(const r of records){
      const parent=r.target.nodeType===1?r.target:r.target.parentElement
      const table=parent?.closest('table')
      if(table)dirty.add(table)
      for(const n of r.addedNodes){
        if(n.nodeType!==1||!n.isConnected||n.matches('style,script,.ny-output'))continue
        if(n.matches('table'))dirty.add(n)
        if(!n.matches('td,th,span,option'))for(const t of n.querySelectorAll('table'))dirty.add(t)
      }
    }
    if(dirty.size&&!task)task=requestAnimationFrame(()=>{
      task=0
      for(const table of dirty)transform(table)
      dirty.clear()
    })
  })
  observer.observe(document.body,{childList:true,subtree:true,characterData:true})
}
