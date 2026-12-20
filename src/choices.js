import {createApp,h,ref,nextTick,onBeforeUnmount} from 'vue'
import {MiuixButton,MiuixCard} from 'miuix-vue'
import theme from 'miuix-vue/style.css'
import choices from './choices.css'
import {datePickers} from './shell.js'

export const Choice={
  props:['items','index','label','disabled','onSelect'],
  setup(props){
    const open=ref(false),pointer=ref(-1),box=ref(null),popup=ref(null)
    function dismiss(){open.value=false}
    function outside(e){if(!e.composedPath().includes(box.value))dismiss()}
    function resize(){if(open.value)position()}
    function position(){
      if(!popup.value||!box.value)return
      const b=box.value.getBoundingClientRect()
      const maxHeight=Math.min(315,Math.max(b.top,innerHeight-b.bottom)-19)
      const width=Math.min(innerWidth-24,Math.max(b.width,210))
      Object.assign(popup.value.style,{width:width+'px',maxHeight:Math.max(90,maxHeight)+'px',left:Math.max(10,Math.min(innerWidth-width-12,b.left))+'px',top:innerHeight-b.bottom>=maxHeight+10?b.bottom+6+'px':'auto',bottom:innerHeight-b.bottom>=maxHeight+10?'auto':innerHeight-b.top+6+'px'})
    }
    function setPointer(i){
      pointer.value=i
      nextTick(()=>popup.value?.querySelector('[data-focus=true]')?.scrollIntoView({block:'nearest'}))
    }
    function toggle(){
      if(open.value){dismiss();return}
      if(props.disabled)return
      open.value=true
      nextTick(()=>{if(popup.value?.showPopover)popup.value.showPopover();position();setPointer(props.index)})
    }
    function select(index){
      if(props.disabled||!props.items[index]||props.items[index].disabled)return
      props.onSelect(index)
      dismiss()
      box.value?.querySelector('button')?.focus({preventScroll:true})
    }
    function keys(e){
      if(e.key==='Tab'){dismiss();return}
      if(!['ArrowUp','ArrowDown','Enter',' ','Escape','Home','End'].includes(e.key))return
      e.preventDefault()
      e.stopPropagation()
      if(e.key==='Escape'){dismiss();return}
      if(!open.value){toggle();return}
      if(e.key==='Enter'||e.key===' '){select(pointer.value);return}
      const length=props.items.length
      const step=['ArrowUp','End'].includes(e.key)?-1:1
      let i=e.key==='Home'?-1:e.key==='End'?0:pointer.value
      for(let k=0;k<length;k++){i=(i+step+length)%length;if(!props.items[i].disabled){setPointer(i);break}}
    }
    document.addEventListener('pointerdown',outside,true)
    window.addEventListener('resize',resize)
    document.addEventListener('scroll',resize,true)
    onBeforeUnmount(()=>{document.removeEventListener('pointerdown',outside,true);window.removeEventListener('resize',resize);document.removeEventListener('scroll',resize,true)})
    return ()=>h('span',{class:'mi-choice',ref:box,onKeydown:keys},[
      h(MiuixButton,{disabled:props.disabled,'aria-label':props.label,'aria-haspopup':'listbox','aria-expanded':open.value,onClick:toggle},()=>[h('span',props.items[props.index]?.text||'请选择'),h('svg',{viewBox:'0 0 16 16',width:16,height:16,fill:'none',stroke:'currentColor','stroke-width':1.9},h('path',{d:'M4 6l4 4 4-4'}))]),
      open.value?h('div',{popover:'manual',class:'mi-options',ref:popup,role:'listbox','aria-label':props.label},[
        h(MiuixCard,{},()=>props.items.map((item,i)=>h('button',{type:'button',role:'option',tabindex:-1,disabled:item.disabled,'aria-selected':props.index===i,'data-focus':pointer.value===i,onClick:()=>select(i)},[item.text,h('span',i===props.index?'✓':'')])))
      ]):null
    ])
  }
}
export function installChoices(){
  const active=new Map()
  let pending=0
  function scan(){
    pending=0
    for(const [select,state] of active){
      if(!select.isConnected||!state.host.isConnected||select.multiple||select.size>1||select.nextElementSibling?.matches('.chosen-container,.select2,.select2-container')){
        state.app.unmount()
        state.host.remove()
        select.removeAttribute('data-ny-picker')
        active.delete(select)
      }
    }
    for(const s of document.querySelectorAll('select:not([multiple])')){
      if(s.size>1 || s.closest('.select2-container,.chosen-container,'+datePickers)||s.nextElementSibling?.matches('.chosen-container,.select2,.select2-container'))continue
      if(!active.has(s)){
        if(!s.getClientRects().length||s.hidden||s.style.display==='none')continue
        const host=document.createElement('span')
        host.className='ny-choice-host'
        if(s.closest('[data-ny-room-query],html[data-ny-retake] #searchForm'))host.dataset.nyChoiceFill=s.matches('#cdlb_id,#cdejlb_id')?'pair':'single'
        const root=host.attachShadow({mode:'open'})
        const style=document.createElement('style')
        style.textContent=theme+'\n'+choices
        const mount=document.createElement('span')
        root.append(style,mount)
        s.before(host)
        s.dataset.nyPicker=''
        const version=ref(0)
        const label=s.getAttribute('aria-label')||s.labels?.[0]?.textContent.trim()||s.title||s.name||'选择'
        const app=createApp({render(){
          version.value
          const items=[...s.options].map(o=>({text:o.label||o.text,disabled:o.disabled||o.parentElement.disabled||o.hidden}))
          return h(Choice,{items,index:s.selectedIndex,label,disabled:s.matches(':disabled'),onSelect:i=>{
            if(s.selectedIndex!==i){
              s.selectedIndex=i
              s.dispatchEvent(new Event('input',{bubbles:true}))
              s.dispatchEvent(new Event('change',{bubbles:true}))
              schedule()
            }
          }})
        }})
        app.mount(mount)
        active.set(s,{app,host,version})
      }else { const state=active.get(s); state.host.hidden=s.hidden||s.style.display==='none'||s.classList.contains('hidden')||s.classList.contains('hide');state.version.value++ }
    }
  }
  function schedule(){if(!pending)pending=requestAnimationFrame(scan)}
  const observer=new MutationObserver(rs=>{
    if(rs.some(r=>r.target.closest?.('select')||r.target.matches?.('fieldset,.tab-pane,.modal,.collapse')||[...r.addedNodes,...r.removedNodes].some(n=>n.nodeType===1&&(n.matches('select,option,.chosen-container,.select2,.ny-choice-host')||n.querySelector('select')))))schedule()
  })
  observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['selected','disabled','hidden','class','multiple','style']})
  for(const type of ['change','reset','input'])document.addEventListener(type,schedule,true)
  scan()
}
