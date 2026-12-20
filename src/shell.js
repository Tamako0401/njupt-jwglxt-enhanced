import sheet from './surface.css'
const page=document.documentElement
export const datePickers='.ui-datepicker,.ui-datepicker-calendar,.datepicker,.layui-laydate,.ui-timepicker-table,.daterangepicker'
const modal='.modal,.ui-dialog,.modal-backdrop,.ui-widget-overlay,.layui-layer,.layui-layer-shade,.bootbox,.popover,.dropdown-menu,.datepicker,.select2-container--open,.sweet-alert,.sweet-overlay,.swal2-container,.swal-overlay,.jconfirm,[role=alertdialog],[role=dialog],dialog,.toast,.alert,.tooltip,.layui-laydate,.ui-datepicker,.dropdown-backdrop'
const ignore='script,style,link,meta,noscript,template,input[type=hidden]'
const ignoredBar='.navbar-brand,.navbar-header,.footer,.footer_jw,.footer_index,.navbar-default:not(:has(.btn,.nav-tabs,input,select,.dropdown-menu,.navbar-right)),.copyright,.page-header>h1:only-child'
const selectors={
  query:'.searchbox,.searchBox,.sl_mod,.query,.formbox,.filter,.search-form,.search-area,.form-inline,.form-horizontal,.query-form,form:has(select,input:not([type=hidden]),textarea)',
  tabs:'.nav-tabs,.nav-pills,.tab-nav,.tab-list,[role=tablist]',
  actions:'.toolbox,.btn-toolbar,.toolbar,.ui-userdata,.action-bar,.fixed-table-toolbar,.form-actions,.btn-group',
  table:'.ui-jqgrid,.table-responsive,.bootstrap-table,.datagrid,.dataTables_wrapper,.right_table,.right_table_body,.fixed-table-container',
  section:'.panel,.panel-group,.list-group,.well,.question,.course-item,.list-group-item,.form-section,fieldset,.pjzb,.outer_xkxx,.tjxk_list,.tab-content,.box,.card,.treeview,.ztree',
  message:'.alert,.notice,.help-block,.warning,.tips,[role=alert]',
  popup:'.modal-content,.ui-dialog,.layui-layer,.sweet-alert,dialog',
  page:'.ui-jqgrid-pager,.pagination,.fixed-table-pagination,.pager,.ui-pg-table',
  field:'.form-group,.input-group,.control-group,.form-item'
}
function mark(n){
  if(n.nodeType!==1||n.id==='njupt-miuix'||n.matches(ignore+',.ny-output'))return
  if(n.matches(ignoredBar)){n.dataset.nyBlock='brand';return}
  for(const [kind,selector] of Object.entries(selectors)){
    if(n.matches(selector)){n.dataset.nyBlock=kind;return}
  }
  if(n.matches('table')&&!n.closest('.ui-jqgrid,.modal,.table-responsive,'+datePickers))n.dataset.nyBlock='plain'
  else if(n.hasAttribute('data-ny-block'))n.removeAttribute('data-ny-block')
}
const pick=Object.values(selectors).join(',')+',table,'+ignoredBar
function walk(n){
  if(n.nodeType!==1 || n.id==='njupt-miuix'||n.matches('script,style,.ny-output'))return
  mark(n)
  n.querySelectorAll(pick).forEach(mark)
}
export function install(host){
  const style=document.createElement('style')
  style.textContent=sheet
  document.head.append(style)
  const body=document.body
  page.dataset.nyShell=''
  // The browser projects original form and grid nodes into the new layout.
  // No control cloning, proxy clicks, form ownership changes or frame reloads.
  const slotFor=n=>{
    if(n===host)return 'top'
    if(n.matches(modal))return 'overlays'
    return ''
  }
  function assign(n){
    if(n.nodeType!==1||n.matches(ignore))return
    const slot=slotFor(n)
    if(slot && n.slot!==slot)n.slot=slot
    else if(!slot && n.hasAttribute('slot'))n.removeAttribute('slot')
  }
  if(!body.shadowRoot && body.attachShadow){
    try{
      const shell=body.attachShadow({mode:'open'})
      const local=document.createElement('style')
      local.textContent=':host{display:block}.wrap{width:100%;margin:0;padding:22px clamp(16px,2.3vw,52px) 45px;box-sizing:border-box}.surface{display:flow-root;min-width:0}.top{margin-bottom:20px}@media(max-width:640px){.wrap{padding:12px}.top{margin-bottom:12px}}@media print{.top{display:none}.wrap{padding:0}}'
      const box=document.createElement('div')
      box.className='wrap'
      const add=(name,cls)=>{
        const block=document.createElement('div')
        block.className=cls
        const slot=document.createElement('slot')
        if(name)slot.name=name
        block.appendChild(slot)
        box.appendChild(block)
      }
      add('top','top');add('','surface')
      const overlays=document.createElement('slot')
      overlays.name='overlays'
      shell.append(local,box,overlays)
      for(const n of body.children)assign(n)
    }catch{page.dataset.nyShell='flow'}
  }else page.dataset.nyShell='flow'
  for(const n of body.children)walk(n)
  const observer=new MutationObserver(changes=>{
    const added=new Set()
    for(const r of changes){
      if(r.type==='attributes'){
        if(r.target.parentElement===body)assign(r.target)
        if(!r.target.matches('tr,td,th,input,button,span'))mark(r.target)
      }else{
        for(const n of r.addedNodes)if(n.nodeType===1&&n.isConnected){
          if(n.parentElement===body)assign(n)
          if(!n.matches('td,th,option,span,i'))added.add(n)
        }
      }
    }
    for(const n of added)if(!added.has(n.parentElement))walk(n)
  })
  observer.observe(body,{subtree:true,childList:true,attributes:true,attributeFilter:['class','role']})
}
