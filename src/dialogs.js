import {noticeRoots,styleNotice,noticeCancel,loadNotices,loadingRoots,styleLoading} from './notices.js'
import css from './dialogs.css'
const selector=noticeRoots
const statusSelector=loadingRoots+',[data-ny-loading]'
const watched=selector+','+statusSelector
const trigger='.close,[data-dismiss=modal],[data-bs-dismiss=modal],.ui-dialog-titlebar-close,.layui-layer-close,.bootstrap-dialog-close-button button'
const live=el=>el.isConnected&&!el.hidden&&el.getClientRects().length>0&&getComputedStyle(el).visibility!=='hidden'
function topmost(){
  return [...document.querySelectorAll('[data-ny-dialog]')].filter(live)
    .sort((a,b)=>(parseInt(getComputedStyle(a).zIndex)||0)-(parseInt(getComputedStyle(b).zIndex)||0)).at(-1)
}
function dismiss(el){
  if(!el||el!==topmost())return
  const notice=el.hasAttribute('data-ny-notice')
  const native=[...el.querySelectorAll(trigger)].find(n=>!n.matches('[disabled],.disabled,.ny-dismiss')&&n.closest('[data-ny-dialog]')===el&&(!notice||n.matches('.close,.ui-dialog-titlebar-close,.layui-layer-close')||n.closest('.modal-header,.ui-dialog-titlebar')))
  if(notice&&!native){
    const cancel=noticeCancel(el)
    if(cancel){cancel.click();return}
    if(!el.matches('dialog[open]'))return
  }
  if(native){
    native.click()
    return
  }
  if(el.matches('dialog[open]')){el.close();return}
  try{
    const page=typeof unsafeWindow!=='undefined'?unsafeWindow:window
    const instance=page.bootstrap?.Modal?.getInstance?.(el)
    if(instance){instance.hide();return}
    if(page.jQuery){
      const obj=page.jQuery(el)
      if(obj.data('bs.modal')||obj.data('modal')){obj.modal('hide');return}
      if(el.matches('.ui-dialog')&&obj.find('.ui-dialog-content').length&&page.jQuery.fn.dialog){
        obj.find('.ui-dialog-content').dialog('close')
        return
      }
    }
  }catch{}
  // Only a read-only data dialog can use this fallback. Do not bypass a
  // confirmation or validation dialog when the school has not offered Close.
  if(!el.querySelector('table,.ui-jqgrid')||el.querySelector('input[type=password],input[type=file],form [required]'))return
  el.style.display='none'
  el.classList.remove('in','show')
  el.setAttribute('aria-hidden','true')
  if(!topmost()){
    document.querySelectorAll('.modal-backdrop,.ui-widget-overlay,.layui-layer-shade').forEach(n=>n.remove())
    document.body.classList.remove('modal-open')
  }
}
export function installDialogs(){
  const style=document.createElement('style')
  style.textContent=css
  document.head.appendChild(style)
  loadNotices()
  function enhance(el){
    if(el.parentElement?.closest(selector)||!el.matches(selector))return
    const box=el.querySelector('.modal-content,.ui-dialog-content,.layui-layer-content')||el
    const bar=el.querySelector('.modal-header,.ui-dialog-titlebar,.layui-layer-title,.bootstrap-dialog-header,.modal-title')
    const hasTable=!!el.querySelector('.ui-jqgrid,table')
    const isNotice=styleNotice(el)
    if(isNotice){
      el.dataset.nyDialog='notice'
      const hasClose=!!el.querySelector('.modal-header .close,.modal-header [data-dismiss=modal],.modal-header [data-bs-dismiss=modal],.bootstrap-dialog-close-button button,.ui-dialog-titlebar-close')
      if(!hasClose){
        el.querySelector('.ny-dismiss')?.remove()
        return
      }
    }
    if(!bar&&!hasTable&&!isNotice)return
    if(!el.querySelector(trigger)&&!hasTable&&!el.matches('dialog'))return
    el.setAttribute('data-ny-dialog',isNotice?'notice':hasTable?'data':'popup')
    if(el.querySelector('.ny-dismiss'))return
    const close=document.createElement('button')
    close.type='button'
    close.className='ny-dismiss'
    close.setAttribute('aria-label','关闭弹窗')
    close.title='关闭 (Esc)'
    close.textContent='×'
    close.addEventListener('click',e=>{e.stopPropagation();dismiss(el)})
    ;(bar||box).prepend(close)
  }
  function scan(){
    document.querySelectorAll(selector).forEach(enhance)
    document.querySelectorAll(statusSelector).forEach(styleLoading)
  }
  let scheduled=false
  const observer=new MutationObserver(rs=>{
    const relevant=rs.some(r=>(r.target.nodeType===1?r.target:r.target.parentElement)?.closest?.(watched)||
      [...r.addedNodes].some(n=>n.nodeType===1&&(n.matches(watched)||n.querySelector(watched))))
    if(relevant&&!scheduled){
      scheduled=true
      queueMicrotask(()=>{scheduled=false;scan()})
    }
  })
  observer.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['open','role','class','disabled']})
  scan()
  document.addEventListener('keydown',e=>{
    if(e.key!=='Escape'||e.isComposing||e.defaultPrevented)return
    const el=topmost()
    if(!el||e.composedPath().some(n=>n.matches?.('[aria-expanded=true],.mi-choice,.mi-options,.select2-search__field')))return
    if(el.hasAttribute('data-ny-notice')&&!el.querySelector('.ny-dismiss')&&!noticeCancel(el))return
    e.preventDefault()
    e.stopPropagation()
    dismiss(el)
  },true)
  document.addEventListener('click',e=>{
    const el=topmost()
    if(!el||el.dataset.nyDialog!=='data'||el.matches('[data-backdrop=static],[data-bs-backdrop=static]'))return
    if(e.target===el&&el.matches('.modal')||e.target.matches?.('.modal-backdrop,.ui-widget-overlay,.layui-layer-shade')){
      e.stopPropagation()
      dismiss(el)
    }
  },true)
}
