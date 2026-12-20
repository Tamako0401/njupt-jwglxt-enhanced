import {bindExpansion,normalizeFilters,queryLayout,decorateOfferings,catalogLoading} from './course-refresh.js'
import refreshCSS from './course-refresh.css'
import {createApp,h,ref,shallowRef} from 'vue'
import {MiuixButton,MiuixCard} from 'miuix-vue'
import theme from 'miuix-vue/style.css'
import styles from './enrollment.css'

const selector='.modal,.ui-dialog,.layui-layer,[role=dialog],.ny-sheet-bar,.ny-sheet-mask,#njupt-miuix,.ny-filter-title'
const caption=el=>(el?.textContent||'').trim().replace(/\s/g,'')
const fields='a,button,label,[role=button],[onclick],input:not([type=hidden]),select,.ny-choice-host,dd,li,[data-value]'
const basic=/^(上课星期|星期|星期几|上课节次|节次|有无余量|是否有余量|是否有课余量|是否重修|重修|余量|上课校区|校区)$/
const fieldNames=/^(上课星期|星期|星期几|上课节次|节次|有无余量|是否有余量|是否有课余量|是否重修|重修|余量|上课校区|校区|开课学院|开课单位|开课部门|年级|学院|所属学院|专业|课程类别|课程类型|课程性质|课程归属|课程属性|教学模式|授课方式|课程模块|课程分类|课程种类|课程标记|上课地点|教师职称|上课周次|上课时间|教学班|授课语言|考试方式|已选条件|已选筛选条件)$/
const visible=el=>!el.matches('[hidden],.hide,.hidden,[aria-hidden=true]')&&el.style.display!=='none'
function normalize(el){
  const direct=[...el.childNodes].filter(n=>n.nodeType===3).map(n=>n.nodeValue).join('').replace(/\s/g,'')
  const own=direct.replace(/[：:]$/,'')
  return fieldNames.test(own)?own:caption(el).replace(/[：:]$/,'')
}

// Hide only the superseded drawer handle. A wrapper can contain the live
// ranking controls, so never hide a parent of the selected-course list.
function hideOldRail(area){
  const likely='.right_toggle,.right_open,.right_close,.right_show,.right_hide,.slide_toggle,.right_side_btn,.right_btn,.rightbar,.right_title,.right_top,.right_tab,.right_menu,.right_box_btn,.right_div_btn,.right_div_title,.right_nav,.xk-right-tab,.xk_sidebar,.xk-info,.right_fixed,[id*=right i],[class*=right i],[class*=sidebar i],[class*=float i],[class*=slide i],[style*="fixed"],[title*="选课信息"]'
  const seeds=new Set(document.querySelectorAll(likely))
  const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT)
  let node
  while((node=walker.nextNode())){
    if(!/选课信息|已选课程|已选|^选$/.test(node.nodeValue.trim()))continue
    const parent=node.parentElement
    if(!parent||parent.closest('script,style,td,th,'+selector))continue
    for(let el=parent,i=0;el&&el!==document.body&&i<5;el=el.parentElement,i++){
      if(el.contains(area)||el.querySelector('table,.form-horizontal'))break
      seeds.add(el)
    }
  }
  for(const el of seeds){
    if(el===area||el.contains(area)||el.closest(selector+',td,th')||el.querySelector('table,select,input:not([type=hidden]),.form-horizontal,form,.right_table_head,.ny-sheet-handle'))continue
    const name=caption(el).replace(/[>><《》〈〉‹›«»××（）()|·:：\-【】\[\]]/g,'')
    const isRail=/^(?:我的)?选课信息(?:已选(?:课程)?\d*(?:门|项)?)?$/.test(name)
    const isCount=/^(?:我的)?已选(?:课程)?\d*(?:门|项)?$/.test(name)
    const hint=el.matches(likely)
    if(!isRail && !isCount && !/选课信息/.test(el.title||'') && !(hint&&!name))continue
    const css=getComputedStyle(el),rect=el.getBoundingClientRect()
    const edge=rect.width>0 && rect.width<110 && rect.right>=innerWidth-115
    const narrow=edge&&rect.height>80
    if((isRail&&(hint||edge||/fixed|absolute/.test(css.position))) ||
       (isCount&&(narrow||hint&&/fixed|absolute/.test(css.position))) ||
       (hint && narrow && !name && !el.querySelector('button,a'))||
       (narrow && /选课信息/.test(el.title||''))){
      el.setAttribute('data-ny-legacy-handle','')
    }
  }
  // A rail can be wider than the viewport sliver which is actually visible.
  // Never hide the drawer itself or other tools sharing this outside edge.
  for(const handle of document.querySelectorAll('[data-ny-legacy-handle]')){
    for(let outer=handle.parentElement;outer&&outer!==document.body;outer=outer.parentElement){
      if(outer===area||outer.contains(area)||outer.querySelector('table,form,.form-horizontal,input,select')||outer.closest(selector))break
      const rect=outer.getBoundingClientRect()
      const edgeWidth=Math.min(document.documentElement.clientWidth,rect.right)-Math.max(0,rect.left)
      const edgeOnly=edgeWidth>0&&edgeWidth<=110&&rect.right>=document.documentElement.clientWidth-4
      const hasOtherControls=[...outer.querySelectorAll('button,a,[role=button],[contenteditable]')].some(el=>!el.closest('[data-ny-legacy-handle]'))
      if(!edgeOnly||caption(outer).length>26||hasOtherControls)break
      outer.setAttribute('data-ny-legacy-handle','')
    }
  }
}
function suppressEmptyRail(area){
  // A placeholder can become a real control after an asynchronous update.
  for(const el of document.querySelectorAll('[data-ny-empty-rail]')){
    if(caption(el)||el.matches('[onclick],[tabindex],[role=button],[contenteditable]')||
       el.querySelector('input,button,a,select,form,table,iframe,textarea,[onclick],[tabindex],[role=button],[contenteditable]'))delete el.dataset.nyEmptyRail
  }
  if(!matchMedia('(max-width:1040px)').matches)return
  const width=document.documentElement.clientWidth
  // Only inspect fixed, tall, non-interactive remnants at the very edge.
  // Leave ordinary scrollbars, dialogs and unrelated floating controls alone.
  const candidates=new Set()
  for(const y of [.14,.53,.76]){
    for(const el of document.elementsFromPoint(width-4,innerHeight*y)){
      if(el===document.body||el===document.documentElement||el===area||el.contains(area)||area.contains(el))continue
      if(el.closest(selector+',.modal-backdrop,.ui-widget-overlay,.layui-layer-shade,[data-ny-available],[data-ny-filters],.left_div'))continue
      if(!el.matches('div,aside,section,span')||el.matches('[onclick],[tabindex],[role=button],a,[contenteditable]')||el.querySelector('input,button,a,select,form,table,iframe,textarea,[onclick],[tabindex],[role=button],[contenteditable]'))continue
      if(caption(el))continue
      const b=el.getBoundingClientRect()
      if(b.left<width-92||b.right<width-4||b.top>10||b.height<innerHeight*.8)continue
      const style=getComputedStyle(el)
      if(style.position==='fixed'&&(/right|rail|slide|sidebar|drawer|xkxx|yxkc/i.test(el.id+' '+el.className)||b.right>width+20)&&
          (style.boxShadow!=='none'||style.backgroundColor!=='rgba(0, 0, 0)'||style.borderLeftWidth!=='0px'))candidates.add(el)
    }
  }
  for(const el of candidates)el.dataset.nyEmptyRail=''
}
function rowsIn(root){
  const results=new Map()
  const names=root.querySelectorAll('dt,th,td,span,label,b,strong,div,li,p,h4,legend,.control-label')
  for(const label of names){
    if(label.closest(selector+',[data-ny-selected],.ui-jqgrid,.ny-prefs,option,.ny-choice-host'))continue
    const key=normalize(label)
    if(!fieldNames.test(key)||label.querySelector('input:not([type=hidden]),select,button')||caption(label).length>15)continue
    let row=label.parentElement
    for(let level=0;row&&row!==document.body&&level<5;level++,row=row.parentElement){
      if(row.matches('table,tbody,form,.container,.container-fluid,[data-ny-selected]'))break
      const targets=[...row.querySelectorAll(fields)].filter(x=>!label.contains(x)&&!x.contains(label)&&!x.closest(selector))
      if(!targets.length&&!key.startsWith('已选'))continue
      if(row.querySelectorAll('dt,.control-label').length>1)break
      if([...results.keys()].some(other=>other===row||row.contains(other)||other.contains(row)))break
      let heading=label
      while(heading.parentElement&&heading.parentElement!==row)heading=heading.parentElement
      results.set(row,{heading,key})
      break
    }
  }
  return results
}
const activeSelector='.active,.selected,.checked,.chosen,.on,.cur,.current,.is-selected,.sel,.sift_cur,.selected-item,.filter-selected,.item-active,[aria-pressed=true],[aria-selected=true],[data-selected=true],input:checked'
function decorateFilters(rows,root){
  const chips=[]
  let advanced=0
  const seen=new Set()
  for(const [row,{heading,key}] of rows){
    const category=key.startsWith('已选')?'summary':basic.test(key)?'base':'more'
    if(category==='more')advanced++
    row.dataset.nyFilterRow=category
    heading.dataset.nyFilterName=''
    for(const child of row.children){
      if(child===heading||child.matches('script,style,input[type=hidden]'))continue
      if(!child.matches('button,a,select,input,label,.ny-choice-host')&&!child.matches('[onclick]'))child.dataset.nyFilterOptions=''
    }
    if(category==='summary')continue
    for(const node of row.querySelectorAll('a,button,li,[role=button],[onclick],label,[data-value],input[type=checkbox],input[type=radio]')){
      if(heading.contains(node)||node.contains(heading)||node.closest('.ny-filter-title,.ny-choice-host')||node.matches('li:has(ul),li:has(a),li:has(button)'))continue
      const option=node.matches('input')?node.closest('label')||node:node
      const value=caption(option)
      if(!value||value.length>58||option.querySelector('a,button')||option.matches('input'))continue
      if(/^(更多|更多选项|展开|收起|展开更多|全部选项|多选|单选|确定|清空|查询|重置条件)$/.test(value)){
        option.dataset.nyFilterCommand=''
        continue
      }
      const parent=option.parentElement
      const selected=option.matches(activeSelector)||!!option.querySelector(activeSelector)||parent.matches('li')&&parent.matches(activeSelector)
      option.dataset.nyOption=selected?'on':'off'
      if(selected&&!/^(全部|不限|全部课程)$/.test(value)&&!seen.has(key+value)){
        seen.add(key+value);chips.push({name:key,value})
      }
    }
    for(const select of row.querySelectorAll('select')){
      for(const opt of select.selectedOptions){
        const text=caption(opt)
        if(opt.value&&text&&!/^全部|不限|请选择/.test(text)&&!seen.has(key+text)){
          seen.add(key+text);chips.push({name:key,value:text})
        }
      }
    }
  }
  return {advanced,chips}
}
function commonRoot(nodes){
  let root=nodes[0]?.parentElement
  while(root&&root!==document.body&&!nodes.every(n=>root.contains(n)))root=root.parentElement
  return root
}
function filterHeader(host,extra,toggle){
  const shadow=host.attachShadow({mode:'open'})
  const sheet=document.createElement('style')
  sheet.textContent=theme+'\n'+styles
  const pane=document.createElement('div')
  shadow.append(sheet,pane)
  const view=shallowRef({chips:[],advanced:0})
  const app=createApp({render(){
    const {chips,advanced}=view.value
    return h(MiuixCard,{class:'filter-heading'},()=>h('div',{class:'filter-caption'},[
      h('div',{class:'filter-line'},[
        h('strong','课程筛选'),
        chips.length?h('small','已选 '+chips.length+' 项'):null,
        advanced||view.value.hasNative?h(MiuixButton,{type:'default','aria-expanded':extra.value,onClick:toggle},()=>extra.value?'收起更多筛选':'更多筛选'+(advanced?'  '+advanced:'')):null
      ]),
      chips.length&&!view.value.hasSummary?h('div',{class:'selected-criteria'},chips.map(item=>h('span',[h('em',item.name),item.value]))):null
    ]))
  }})
  app.mount(pane)
  return {view,app,extra}
}
function filterPanel(){
  let host,control,previous
  const expanded=ref(false),expansion=bindExpansion()
  let mountedRows=new Set()
  return ()=>{
    const rows=rowsIn(document)
    if(rows.size<2)return
    const root=commonRoot([...rows.keys()])
    if(!root||root===document.body||root.closest(selector)||root.contains(document.querySelector('[data-ny-selected]')))return
    for(const old of mountedRows)if(!rows.has(old)&&old.isConnected){
      delete old.dataset.nyFilterRow
      delete old.dataset.nyMoreZone
    }
    mountedRows=new Set(rows.keys())
    if(previous!==root||!host?.isConnected){
      if(control)control.app.unmount()
      host?.remove()
      if(previous)delete previous.dataset.nyFilters
      previous=root
      root.dataset.nyFilters=''
      root.dataset.nyExpanded=String(expanded.value)
      host=document.createElement('div')
      host.className='ny-filter-title'
      if(root.matches('table,tbody,thead,tr,ul,ol,dl')){
        root.before(host)
        host.dataset.nyTarget='sibling'
      }else root.prepend(host)
      control=filterHeader(host,expanded,()=>expansion.toggle(root,expanded))
    }
    const info=decorateFilters(rows,root)
    info.hasNative=expansion.bind(root,expanded)
    info.hasSummary=normalizeFilters(root,rows,expanded.value)
    root.dataset.nyExpanded=String(expanded.value)
    control.view.value=info
    queryLayout(root)
    for(const el of document.querySelectorAll('button,input[type=button],a,.btn')){
      const text=(el.value||caption(el)).trim()
      if(!/^(查询|搜索|重置条件|重置|清空条件)$/.test(text)||el.closest(selector+',[data-ny-selected],table,.ny-filter-title'))continue
      const section=el.closest('.form-group,.searchbox,.input-group,.search-row,.search-bar,.form-inline')||el.parentElement
      if(!section||section.querySelector('[data-ny-filter-row]'))continue
      section.dataset.nyCourseQuery=''
      el.dataset.nyQueryAction=/查询|搜索/.test(text)?'search':'reset'
    }
  }
}
const labelFor=cell=>caption(cell).replace(/[:：]$/,'')
function rankPanel(area,bar){
  const headers=[...area.querySelectorAll('table.right_table_head,.right_table_head table,table:has(thead)')].filter(h=>!h.closest('.modal,.ui-dialog')&&h.closest('[data-ny-selected]')===area)
  const tables=[...area.querySelectorAll('table')].filter(t=>!t.closest('.modal,.ui-dialog')&&!t.parentElement.closest('td,th'))
  const activeGroups=new Set()
  let previous=null
  for(const table of tables){
    const header=headers.includes(table)||table.matches('.right_table_head')
    if(header)previous=table
    if(!previous)continue
    const heading=previous.tHead?.rows[0]||previous.rows[0]
    if(!heading)continue
    const labels=[...heading.cells].map(labelFor)
    if(labels.length<3||!labels.some(t=>/志愿|优先级|选上否|教学班|教师|上课时间/.test(t)))continue
    const dataRows=[...table.rows].filter(row=>row!==heading&&!row.closest('thead,tfoot')&&!row.matches('.jqgfirstrow,.ui-sortable-placeholder,.ui-sortable-helper')&&row.cells.length>=2)
    if(!dataRows.length)continue
    activeGroups.add(previous)
    const group=commonRoot([previous,table])
    if(group&&group!==area&&group.querySelectorAll('table.right_table_head').length<=1)group.dataset.nyCourseGroup=''
    let title=previous.previousElementSibling
    if(!title&&previous.parentElement!==area)title=previous.parentElement.previousElementSibling
    if(title&&!title.querySelector('table')&&!title.matches('table,script,style,.ny-sheet-bar')&&/学分|课程|[（(][\w-]{4,}/.test(caption(title)))title.dataset.nyCourseLabel=''
    if(!heading.querySelector('button,input,a,select,[onclick],[role=button]')){
      heading.dataset.nyRankLabels=''
      if(!previous.contains(dataRows[0]))previous.dataset.nyLabelsOnly=''
    }
    table.dataset.nyPreferences=''
    for(let p=table.parentElement;p&&p!==area&&p!==group;p=p.parentElement){
      if(p.querySelectorAll('table.right_table_head').length>1)break
      p.dataset.nyRowsWrap=''
    }
    for(const row of dataRows){
      if(row.cells.length<labels.length-1||row.querySelector('td[colspan]:not([colspan="1"])'))continue
      row.dataset.nyPreference=''
      for(const [index,cell] of [...row.cells].entries()){
        const label=labels[index]||''
        const text=caption(cell)
        let type=/志愿|排序|优先级|顺序/.test(label)?'rank':/选上|状态|结果/.test(label)?'status':
          /教学班|班级/.test(label)?'class':/老师|教师|授课人/.test(label)?'teacher':
          /上课|时间|节次/.test(label)?'time':/操作|调整/.test(label)?'actions':'other'
        if(type==='other'&&cell.querySelector('a,button,input,select,[onclick]'))type='actions'
        cell.dataset.nyPrefField=type
        cell.dataset.nyPrefLabel=type==='rank'?'志愿':type==='status'||type==='actions'?'':label
        if(type==='status')cell.dataset.nyAdmitted=/已选上|已选中|成功|已确认/.test(text)?'yes':'other'
        delete cell.dataset.nyFullClass
        if(type==='class'){
          const node=cell.querySelector('[title],[data-original-title],.ellipsis')||cell
          const full=node.getAttribute('data-original-title')||node.title||cell.title
          // Full text is often still present; reset ellipsis and the school's
          // absolute positioning before deciding if the title really is needed.
          if(full&&full.length>text.length&&/…|\.\.\./.test(text)&&!cell.matches('[onclick]')&&!cell.querySelector('a,button,select,input,[onclick],[draggable=true]'))cell.dataset.nyFullClass=full
        }
      }
    }
  }
  const number=activeGroups.size||headers.length
  if(bar){
    const count=number?String(number):''
    if(bar.dataset.nyCount!==count)bar.dataset.nyCount=count
  }
}
export function installEnrollment(){
  const style=document.createElement('style')
  style.textContent=styles+'\n'+refreshCSS
  document.head.appendChild(style)
  const filters=filterPanel()
  const loadCourses=catalogLoading()
  let frame=0
  function update(){
    frame=0
    const area=document.querySelector('[data-ny-selected]')
    if(area){
      hideOldRail(area)
      suppressEmptyRail(area)
      rankPanel(area,document.querySelector('.ny-sheet-handle'))
    }
    filters()
    decorateOfferings()
    loadCourses()
  }
  function schedule(){
    if(!frame)frame=requestAnimationFrame(update)
  }
  const observer=new MutationObserver(changes=>{
    if(changes.some(r=>r.type!=='attributes'||r.attributeName==='data-ny-selected'||
       r.target.closest?.('[data-ny-filters],[data-ny-selected],.form-horizontal,.searchbox,.filter-list')||
       r.target.matches?.('[data-ny-available],.course-heading,.filter-row,.right_table_head,[data-ny-course-more],.tjxk_list')))schedule()
  })
  observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['class','checked','aria-pressed','aria-selected','aria-expanded','data-selected','data-ny-selected','disabled','hidden','style','title','data-original-title']})
  for(const event of ['change','click','reset','drop','dragend'])document.addEventListener(event,schedule,true)
  window.addEventListener('resize',schedule)
  update()
}
