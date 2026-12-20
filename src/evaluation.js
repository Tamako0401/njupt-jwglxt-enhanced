import {createApp,h,ref,shallowRef} from 'vue'
import {MiuixSlider} from 'miuix-vue'
import theme from 'miuix-vue/style.css'
import sliderStyle from './evaluation-slider.css'
import pageStyle from './evaluation.css'

const text=n=>String(n?.textContent||'').replace(/\s+/g,' ').trim()
const radio='input[type=radio]'
const groupSelector='.table-xspj td,.table-xspj th,.pjzb-item,.pj-item,.question,[data-evaluation-question]'
const headingSelector='legend,.question-title,.control-label,.pjzb-title,.title'
const excluded='.modal,.ui-dialog,[role=dialog],.ui-jqgrid,.dropdown-menu'
const disabled=n=>n.matches(':disabled,[aria-disabled=true]')||
  !!n.closest('label.disabled,.input-xspj.disabled,[inert],[aria-disabled=true]')

function describe(container){
  const radios=[...container.querySelectorAll(radio)].filter(input=>input.closest(groupSelector)===container)
  const first=radios[0]
  if(radios.length<2||!first.name||container.closest(excluded))return
  const options=[]
  for(const input of radios){
    if(input.name!==first.name||input.form!==first.form)return
    const label=input.labels?.[0]||input.closest('label')
    const wrapper=input.closest('.input-xspj,.radio-inline,.radio')||label
    if(!wrapper||!container.contains(wrapper)||wrapper.querySelectorAll(radio).length!==1||
      wrapper.querySelector('button,select,textarea,a,input:not([type=radio],[type=hidden])'))return
    // Keep unrecognised or partially hidden option sets in the original form.
    if(wrapper.matches('.hidden,.hide,[hidden]')||getComputedStyle(wrapper).display==='none')return
    const title=text(label)||text(wrapper)||input.getAttribute('aria-label')||input.title
    if(!title)return
    options.push({input,wrapper,title,disabled:disabled(input)})
  }
  const row=container.closest('tr')
  const prompt=container.querySelector(headingSelector)||row?.cells[0]
  const name=prompt&&prompt!==container?text(prompt):container.getAttribute('aria-label')
  return {options,name:name||'评价选项',selected:options.findIndex(o=>o.input.checked)}
}

function mountSlider(container,initial){
  const host=document.createElement('div')
  host.className='ny-eval-scale'
  const root=host.attachShadow({mode:'open'})
  const css=document.createElement('style')
  css.textContent=theme+'\n'+sliderStyle
  const target=document.createElement('div')
  root.append(css,target)
  const state=shallowRef(initial)
  const preview=ref(null)
  let gesture=null
  const sameOptions=next=>next.options.length===state.value.options.length&&next.options.every((o,i)=>{
    const current=state.value.options[i]
    return o.input===current.input&&o.wrapper===current.wrapper&&o.title===current.title&&o.disabled===current.disabled
  })
  function sync(next){
    if(!next||!sameOptions(next))return false
    if(state.value.selected!==next.selected||state.value.name!==next.name){
      cancel()
      state.value=next
    }
    return true
  }
  function cancel(){gesture=null;preview.value=null}
  function choose(i){
    const options=state.value.options
    const option=options[i]
    if(!host.isConnected||!option?.input.isConnected||!container.contains(option.input)||disabled(option.input))return
    const next=describe(container)
    if(!next||!sameOptions(next))return
    // A single activation preserves the original form, validation, scoring and
    // delegated handlers. Never infer an answer or click a save/submit button.
    if(!option.input.checked)option.input.click()
    sync(describe(container))
  }
  function begin(event){
    if(!event.target.closest('.m-slider')||state.value.options.every(o=>o.disabled))return
    if(!event.isPrimary||event.button!==0||gesture!==null){event.stopPropagation();return}
    gesture=event.pointerId
  }
  function finish(event){
    if(gesture!==event.pointerId)return
    const i=preview.value
    cancel()
    if(i!==null)choose(i)
  }
  function key(event){
    const {options,selected}=state.value
    const last=options.length-1
    let i=selected,delta=1
    switch(event.key){
      case 'Home':i=0;break
      case 'End':i=last;delta=-1;break
      case 'ArrowRight':case 'ArrowUp':i++;break
      case 'ArrowLeft':case 'ArrowDown':delta=-1;i=selected<0?last:selected-1;break
      case 'Escape':cancel();return
      default:return
    }
    event.preventDefault()
    event.stopPropagation()
    while(options[i]?.disabled)i+=delta
    if(options[i])choose(i)
  }
  const app=createApp({render(){
    const {options,selected,name}=state.value
    const count=options.length
    const value=preview.value??selected
    const answer=options[value]
    const locked=options.every(o=>o.disabled)
    // A negative sentinel lets the first tick emit an update on an unanswered
    // question. Show the thumb only for a preview or a real answer.
    return h('div',{class:['scale',{blank:!answer,locked}],style:{'--n':count}},
      [h('div',{class:'rail',onPointerdownCapture:begin,onPointerup:finish,
        onPointercancelCapture:cancel,onLostpointercapture:cancel,onKeydown:key},[
        h(MiuixSlider,{
          min:0,max:count-1,step:1,modelValue:value,disabled:locked,showKeyPoints:true,
          'aria-label':name,'aria-valuetext':answer?.title||'未选择','aria-valuenow':answer?value:0,
          tabindex:locked?-1:0,
          'onUpdate:modelValue':i=>{if(gesture!==null)preview.value=options[i]?.disabled?null:i}
        })
      ]),
      h('div',{class:'ticks'},options.map(({title,disabled},i)=>h('button',{
        type:'button',disabled,'aria-pressed':selected===i,class:{highlighted:value===i},
        onClick:()=>choose(i)
      },title))),
      !answer?h('div',{class:'unanswered'},locked?'不可选':'未选择'):null])
  }})
  container.append(host)
  app.mount(target)
  const tabOrder=new Map()
  for(const {wrapper,input} of initial.options){
    wrapper.dataset.nyOriginalRating=''
    tabOrder.set(input,input.getAttribute('tabindex'))
    input.tabIndex=-1
  }
  container.dataset.nyScaleCell=''
  function destroy(){
    cancel()
    for(const {wrapper,input} of initial.options){
      delete wrapper.dataset.nyOriginalRating
      const tabindex=tabOrder.get(input)
      if(tabindex===null)input.removeAttribute('tabindex')
      else input.setAttribute('tabindex',tabindex)
    }
    delete container.dataset.nyScaleCell
    app.unmount()
    host.remove()
  }
  return {host,sync,destroy}
}

function sortKey(event){
  if(event.key!=='Enter'&&event.key!==' ')return
  event.preventDefault()
  event.stopPropagation()
  event.currentTarget.click()
}

function decorateCourseList(){
  const table=document.querySelector('#tempGrid,.jxb-body .ui-jqgrid-btable')
  const left=document.querySelector('.jxb-body')||table?.closest('.panel')
  const panel=document.querySelector('#panel_content,.xspj-body,.panel-pjdx')
  if(left&&panel){
    let shell=left.parentElement
    while(shell&&shell!==document.body&&!shell.contains(panel))shell=shell.parentElement
    if(shell?.matches('.row,.innerContainer,.evaluation-layout')){
      const courses=[...shell.children].find(n=>n.contains(left))
      const evaluation=[...shell.children].find(n=>n.contains(panel))
      if(courses&&evaluation&&courses!==evaluation){
        shell.dataset.nyEvalLayout=''
        courses.dataset.nyEvalCourses=''
        evaluation.dataset.nyEvalQuestions=''
      }
    }
  }
  const grid=table?.closest('.ui-jqgrid')
  const labels=grid?.querySelector('.ui-jqgrid-labels,.ui-jqgrid-htable tr')
  if(!labels)return
  const fields=[...labels.cells].map(cell=>{
    const name=text(cell.querySelector('.ui-jqgrid-sortable')||cell).replace(/排序$/,'')
    const kind=/^(课程|课程名称)$/.test(name)?'course':/^(教师|教师姓名|任课教师)$/.test(name)?'teacher':
      /状态/.test(name)?'status':/教学班/.test(name)?'class':'detail'
    return {kind,name}
  })
  if(!fields.some(f=>f.kind==='course'))return
  for(const header of labels.querySelectorAll('.ui-jqgrid-sortable')){
    if(header.querySelector('input,select,button,a')||getComputedStyle(header).cursor!=='pointer')continue
    const label='按'+text(header)+'排序'
    if(header.tabIndex!==0)header.tabIndex=0
    if(header.getAttribute('role')!=='button')header.setAttribute('role','button')
    if(header.getAttribute('aria-label')!==label)header.setAttribute('aria-label',label)
    header.addEventListener('keydown',sortKey)
  }
  for(const row of table.querySelectorAll('tr.jqgrow')){
    if(row.cells.length!==fields.length)continue
    for(const [i,cell] of [...row.cells].entries()){
      const {kind,name}=fields[i]
      cell.dataset.nyEvalField=kind
      cell.dataset.nyEvalLabel=name
    }
  }
  grid.dataset.nyEvalGrid=''
}

export function evaluationPage(){
  let sheet
  const mounted=new Map()
  return enabled=>{
    if(!enabled&&!mounted.size)return
    if(!sheet){
      sheet=document.createElement('style')
      sheet.textContent=pageStyle
      document.head.append(sheet)
    }
    const active=new Set()
    if(enabled){
      decorateCourseList()
      for(const cell of document.querySelectorAll(groupSelector)){
        const next=describe(cell)
        if(!next)continue
        const item=mounted.get(cell)
        if(!item?.host.isConnected||!item.sync(next)){
          item?.destroy()
          mounted.set(cell,mountSlider(cell,next))
        }
        active.add(cell)
      }
    }
    for(const [cell,item] of mounted)if(!active.has(cell)){
      item.destroy()
      mounted.delete(cell)
    }
  }
}
