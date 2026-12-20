import noticeCSS from './notices.css'

// Keep the original controls and listeners. In particular, dismissing a
// confirmation must never be interpreted as clicking its affirmative action.
export const noticeRoots='.modal,.bootbox,.bootstrap-dialog,.ui-dialog,.layui-layer,.sweet-alert,.swal2-popup,.swal-modal,.jconfirm-box,dialog,[role=alertdialog],[role=dialog]'
const head='.modal-header,.ui-dialog-titlebar,.layui-layer-title,.swal2-title,.swal-title,.jconfirm-title-c,.sweet-alert h2,header'
const body='.modal-body,.bootbox-body,.bootstrap-dialog-message,.ui-dialog-content,.layui-layer-content,.swal2-html-container,.swal-text,.jconfirm-content,.sweet-alert p,[data-message]'
const footer='.modal-footer,.ui-dialog-buttonpane,.layui-layer-btn,.swal2-actions,.swal-footer,.jconfirm-buttons,.sa-button-container,footer'
const button='button,a.btn,a[class*="layui-layer-btn"],input[type=button],input[type=submit],[role=button]'
const closeSelector='.close,.ny-dismiss,.ui-dialog-titlebar-close,.swal2-close,.layui-layer-close,.jconfirm-closeIcon,.bootstrap-dialog-close-button button'
const negative=/^(?:取消|返回|关闭|否|放弃|不再提醒|稍后|cancel|no|close)$/i
const label=n=>(n?.value||n?.textContent||n?.title||'').replace(/\s/g,'')
const loadingText=/^(?:正在请求数据|(?:页面)?正在加载(?:数据)?中?|数据加载中)[.…，,]*(?:请稍[候后][.…]*)?$/
export const loadingRoots='.blockUI.blockMsg,.loadmask-msg,.loading,#loading,[role=status]'
export function styleLoading(el){
  const busy=el.matches(loadingRoots)&&!el.closest(noticeRoots)&&
    !el.querySelector('button,input,select,textarea,'+loadingRoots)&&loadingText.test(label(el))
  el.toggleAttribute('data-ny-loading',busy)
}
const frame='.modal-content,.ui-dialog,.layui-layer,.sweet-alert,.swal2-popup,.swal-modal,.jconfirm-box,dialog'
const warningTitles=/警告|注意|提醒|提示|确认|错误|异常|失败|成功|消息|告警|警示|询问|warning|alert|confirm|error|notice|success/i
const word=/请先|请选择|请选定|未选择|至少选择|请选择一|未选中|不能为空|不可为空|必填|不允许|不能|无权|操作失败|无法|是否|确定要|确认要|警告|注意|请检查|请填写|请勿|已过期|错误|无效/i

export function loadNotices(){
  const style=document.createElement('style')
  style.textContent=noticeCSS
  document.head.appendChild(style)
}

function clearNotice(el){
  el.removeAttribute('data-ny-notice')
  for(const node of el.querySelectorAll('[data-ny-notice-action]'))node.removeAttribute('data-ny-notice-action')
  for(const node of el.querySelectorAll('[data-ny-notice-box]'))node.removeAttribute('data-ny-notice-box')
}

export function styleNotice(el){
  if(!el.matches(noticeRoots))return false
  const heading=el.querySelector(head)
  const title=label(el.querySelector('.modal-title,.bootstrap-dialog-title,.ui-dialog-title,.layui-layer-title,.swal2-title,.swal-title,.jconfirm-title,h2,h3,h4')||heading)
  const message=el.querySelector(body)
  const content=label(message||el)
  const actions=el.querySelector(footer)
  const controls=[...(actions||el).querySelectorAll(button)].filter(n=>!n.matches(closeSelector)&&!n.closest('.modal-header,.ui-dialog-titlebar,.bootstrap-dialog-close-button'))
  const hasForm=el.querySelector('.dy-box,#selectUl,#unselectUl,iframe,object,canvas,.ui-jqgrid,table.timetable1,table.timetable,table#subtab,.bootstrap-table,table thead,table tr:nth-child(3),textarea,select,input:not([type=hidden],[type=button],[type=submit],[type=checkbox],[type=radio])')
  const explicit=el.matches('[role=alertdialog],.bootbox-alert,.bootbox-confirm,.layui-layer-dialog,.sweet-alert,.swal2-popup,.swal-modal,.jconfirm-box,.type-warning,.type-danger,.type-success') ||
    !!el.querySelector('.bootbox-body,.bootstrap-dialog-message,.alert-warning,.alert-danger,.swal2-warning,.swal2-error,.glyphicon-warning-sign,.fa-exclamation-triangle')
  const simple=!!actions&&controls.length>0&&controls.length<=3&&controls.every(n=>negative.test(label(n))||/^(?:确定|确认|知道了|好|是|继续|好的|ok|yes)$/i.test(label(n)))
  const loading=!controls.length&&loadingText.test(content)
  if(hasForm||!content||!(loading||explicit||warningTitles.test(title)||word.test(content)||simple)){
    if(el.hasAttribute('data-ny-notice'))clearNotice(el)
    return false
  }
  const buttons=controls.filter(n=>!n.hidden&&n.style.display!=='none')
  const cancel=buttons.find(n=>negative.test(label(n))||n.matches('.swal2-cancel,[data-bb-handler=cancel],.cancel'))
  const danger=/错误|异常|失败|拒绝|禁止|无效|error/i.test(title)||el.matches('.type-danger,.swal2-icon-error')||!!el.querySelector('.swal2-error')
  const confirm=buttons.length>1&&!!cancel||/是否|确定要|确认要|确认操作/.test(content+title)
  const destructive=confirm&&/删除|移除|撤销|退选|放弃|作废|清空|注销/.test(content+title)
  const success=/成功|success/i.test(title)||el.matches('.type-success,.swal2-icon-success')
  const warning=/警告|注意|告警|警示|提醒/.test(title)||word.test(content)||explicit
  el.dataset.nyNotice=loading?'loading':destructive||danger?'danger':success?'success':confirm?'question':warning?'warning':'info'
  const box=el.matches(frame)?el:el.querySelector('.modal-content,.swal2-popup,.jconfirm-box')||el.querySelector('.modal-dialog')||el
  box.dataset.nyNoticeBox=''
  for(const n of controls){
    n.dataset.nyNoticeAction=n===cancel&&buttons.length>1?'cancel':
      n.matches('.btn-danger,.swal2-deny')||destructive&&n!==cancel?'danger':
      buttons.length===1||n.matches('.btn-primary,.swal2-confirm,[data-bb-handler=confirm],[data-bb-handler=ok],.layui-layer-btn0')||
      /^(?:确[定认]|知道了|好|好的|是|继续|ok|yes)$/i.test(label(n))?'primary':'secondary'
  }
  return true
}
export function noticeCancel(el){
  return [...el.querySelectorAll('[data-ny-notice-action=cancel],.swal2-cancel,.swal-button--cancel,[data-bb-handler=cancel]')]
    .find(n=>!n.disabled&&n.getClientRects().length>0)
}
