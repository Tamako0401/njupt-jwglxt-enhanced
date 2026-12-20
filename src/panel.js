import {accountButton} from './account.js'
import {dashboard} from './week.js'
import dashboardCSS from './dashboard.css'
import {remember,resume,matches,useWorkspace,rail,groupIcon} from './workspace.js'
import workspaceCSS from './workspace.css'
import {createApp,h,ref,shallowRef,nextTick} from 'vue'
import {MiuixButton as Button,MiuixCard as Card,MiuixSearchBar as Search} from 'miuix-vue'
import theme from 'miuix-vue/style.css'
import css from './panel.css'

const paths={
 all:'M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z',
 star:'M12 3l2.88 5.8 6.4.94-4.64 4.52 1.1 6.38L12 17.62l-5.74 3.02 1.1-6.38-4.64-4.52 6.4-.94Z',
 form:'M14 4H6Q4 4 4 6v12q0 2 2 2h12q2 0 2-2v-7 M10 14l.5-3L19 2.5 21.5 5 13 13.5Z',
 user:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M4.5 20q0-6 7.5-6t7.5 6Z',
 book:'M12 6q-4-3-10-1v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
 query:'M17 10.5A6.5 6.5 0 1 1 4 10.5a6.5 6.5 0 1 1 13 0 M15.5 15.5 21 21',
 chat:'M5 4h14q2 0 2 2v10q0 2-2 2h-8l-5 3v-3H5q-2 0-2-2V6q0-2 2-2 M8.5 11l2.5 2.5 4.5-5',
 cal:'M5 5h14q2 0 2 2v11q0 2-2 2H5q-2 0-2-2V7q0-2 2-2 M7 3v4m10-4v4 M3 10h18 M8 14h2m4 0h2 M8 17h2',
 score:'M4 4v16h16 M9 15v-4 M14 15V5 M19 15V8',
 list:'M5 3h14v18H5z M9 8h6 M9 12h6 M9 16h3',
 plus:'M12 3a9 9 0 1 1-.01 0M8 12h8m-4-4v8',
 refresh:'M20 10A8 8 0 1 0 19 16 M20 4v6h-6',
 cross:'M6 6l12 12M18 6 6 18',
}
function icon(key,size=20,fill=false){
  return h('svg',{viewBox:'0 0 24 24',width:size,height:size,fill:fill?'currentColor':'none',stroke:'currentColor','stroke-width':1.85,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':true},h('path',{d:paths[key]||paths.all}))
}
function itemIcon(t,group){
  for(const [regex,id] of [[/成绩|绩点/,'score'],[/课表|考试|时间/,'cal'],[/名单|计划|信息表/,'list'],[/预选|自主选|重修/,'plus'],[/替代|修改/,'form'],[/教材/,'book']])if(regex.test(t))return id
  return group
}
const btn=(label,id,act,opts={})=>h('button',{type:'button',title:label,'aria-label':label,onClick:act,...opts},icon(id,19,opts['aria-pressed']===true))
const action=(label,act,type='default')=>h(Button,{type,onClick:act},()=>label)

export {icon,action,Button,Card,Search,theme,css}
export function mount({root,read,save,scan,notice}){
  const style=document.createElement('style')
  style.textContent=theme+'\n'+css+'\n'+workspaceCSS+'\n'+dashboardCSS
  const target=document.createElement('div')
  target.className='desktop'
  root.append(style,target)
  const list=shallowRef([]),stored=ref(read('favorites',[])),category=ref('全部功能'),term=ref(''),tip=ref('')
  const scrollHome=()=>root.querySelector('main')?.scrollTo(0,0)
  const workspace=useWorkspace(()=>{term.value=''})
  const home=dashboard(root,list,go)
  const account=accountButton(root,icon,home.photo)
  const missed=ref([])
  let quietTimer, lastWarning=''
  let awaitingNotice=!!notice
  notice?.then(()=>{
    awaitingNotice=false
    if(root.host.isConnected)warnOnGap(scan().missed)
  })
  function warnOnGap(gaps){
    if(awaitingNotice||window!==window.top||Number(read('menuQuietUntil',0))>Date.now())return
    clearTimeout(quietTimer)
    if(!gaps.length){missed.value=[];return}
    quietTimer=setTimeout(()=>{
      const signature=[...gaps].sort().join('|')
      if(signature===lastWarning)return
      lastWarning=signature
      missed.value=gaps
      nextTick(()=>{const dialog=root.querySelector('.menu-gap');if(dialog&&!dialog.open)dialog.showModal()})
    },750)
  }
  const page=document.documentElement
  let timer
  const menuSelector='[role=navigation],[role=menu],header,.main-nav,.menu-list,.nav-list,.index_tzgg,.notice,.index_news,.index_gg,.nav,.navbar-nav,.navbar,#cdNav,nav,.dropdown-menu,[role=menu],[role=menubar],#ul_cd,.nav_ul,.menu-list,.top-menu,#menu,.mainnav,.main-nav,.dropdown-toggle,.index_wdyy,.submenu,.menu,.index_wdyy_box'
  const observer=new MutationObserver(records=>{
    if(!records.some(r=>r.target.closest?.(menuSelector)||r.target.parentElement?.closest(menuSelector)||
      [...r.addedNodes,...r.removedNodes].some(n=>n.nodeType===1 && (n.matches(menuSelector)||n.querySelector(menuSelector)))))return
    clearTimeout(timer)
    timer=setTimeout(()=>refresh(),90)
  })
  function layout(){
    page.dataset.nyhome='desk'
  }
  function refresh(manual=false){
    const result=scan()
    warnOnGap(result.missed)
    const items=result.items
    list.value=items
    home.refresh()
    remember(items)
    if(window===window.top)resume(items,go)
    if(!['全部功能','我的收藏'].includes(category.value)&&!items.some(r=>r.group===category.value))category.value='全部功能'
    if(manual)tip.value='已更新，共 '+items.length+' 个入口'
    layout()
  }
  function choose(group){
    workspace.current.value=''
    category.value=group
    term.value=''
    tip.value=''
    page.dataset.nyhome='desk'
    scrollHome()
  }
  function go(row){
    if(!row.node.isConnected || row.node.closest('.disabled,[aria-disabled=true],[disabled]')||row.node.matches('[hidden],.hidden,.hide')){
      refresh()
      tip.value='学校菜单已更新，请重新选择'
      return
    }

    workspace.visit(row)

  }
  function favorite(row){
    const keys=new Set(stored.value)
    if(keys.has(row.key))keys.delete(row.key)
    else keys.add(row.key)
    save('favorites',[...keys])
    stored.value=[...keys]
  }
  function render(){
    const rows=list.value, favorites=rows.filter(r=>stored.value.includes(r.key))
    const groups=[...new Set(rows.map(r=>r.group))]
    const clean=s=>s.toLowerCase().replace(/\s/g,'')
    const q=clean(term.value)
    const title=q?'搜索结果':category.value
    const shown=q?rows.filter(r=>matches(r,term.value)):title==='全部功能'?rows:title==='我的收藏'?favorites:rows.filter(r=>r.group===title)
    const inTab=!!workspace.current.value&&!q
    const heading=inTab?workspace.title():(title==='全部功能'?'教务工作台':title)
    const card=row=>{
      const fav=stored.value.includes(row.key), glyph=itemIcon(row.title,groupIcon(row.group))
      return h('div',{class:'item',key:row.key},[
        h('button',{class:'link',onClick:()=>go(row)},[
          h('i',{class:glyph},icon(glyph,22)),h('span',[row.title,row.path!==row.group?h('small',row.path):null])
        ]),btn((fav?'取消收藏':'收藏')+row.title,'star',()=>favorite(row),{class:'fav','aria-pressed':fav})
      ])
    }
    const homePage=title==='全部功能'&&!inTab
    const ranked=[...favorites,...rows.filter(r=>!favorites.includes(r)&&/个人课表|学生成绩|考试信息|自主选课/.test(r.title)),...rows.filter(r=>!favorites.includes(r)&&!/个人课表|学生成绩|考试信息|自主选课/.test(r.title))]
    const blocks=groups.map(g=>{
      const groupRows=shown.filter(r=>r.group===g)
      return groupRows.length?h('div',{class:'block',key:g},[
        title===g?null:h('h2',g),
        h(Card,{},()=>h('div',{class:'grid'},groupRows.map(card)))
      ]):null
    })
    return h('section',[
      rail({icon,rows,favorites,groups,active:inTab?'':title,onPick:choose,opened:workspace.list()}),
      missed.value.length?h('dialog',{class:'menu-gap',onCancel:()=>missed.value=[],'aria-label':'脚本可能已过时'},[
        h('h2','脚本可能已过时'),
        h('p','学校菜单中还有以下入口未能加入工作台。'),
        h('ul',missed.value.map(x=>h('li',x))),
        h('div',{class:'actions'},[
          action('7 天内不再提醒',()=>{save('menuQuietUntil',Date.now()+7*86400000);root.querySelector('.menu-gap')?.close();missed.value=[]}),
          action('知道了',()=>{root.querySelector('.menu-gap')?.close();missed.value=[]},'primary')
        ])
      ]):null,
      h('article',[
        h('header',{class:'page-heading'},[
          h('h1',[heading,inTab?null:h('small',shown.length+' 项')]),
          h(Search,{label:'搜索全部教务功能',onSearch:()=>{if(q&&shown.length===1)go(shown[0])},cancelText:'取消',modelValue:term.value,'onUpdate:modelValue':v=>{term.value=v;tip.value='';scrollHome()}}),
          btn('重新读取菜单','refresh',()=>refresh(true)),account()
        ]),
        workspace.render(inTab),
        h('main',{tabindex:0,style:{display:inTab?'none':''}},[
          tip.value?h('p',{role:'status'},tip.value):null,
          !rows.length?h('p',{role:'status'},'正在读取教务菜单…'):null,
          homePage?h('div',{class:'dashboard'},[
            h('div',{class:'frequent'},[
              h('div',{class:'week-title'},[h('b','常用功能'),h('small','星标优先')]),
              h('div',{class:'quick'},ranked.slice(0,4).map(r=>h('button',{type:'button',onClick:()=>go(r)},[icon(itemIcon(r.title,'book'),24),r.title]))),
              ...blocks
            ]),
            home.render()
          ]):blocks,
          rows.length && !shown.length?h('div',{class:'empty'},[
            icon(q?'query':title==='我的收藏'?'star':'all',38),
            h('p',q?'没有匹配的功能':title==='我的收藏'?'点击功能旁的星标即可收藏':'当前分类没有入口'),
            action('查看全部功能',()=>choose('全部功能'),'primary')
          ]):null,
        ])
      ])
    ])
  }
  refresh()
  createApp({render}).mount(target)
  observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['disabled','aria-disabled','hidden','class','data-url','href','style','role','data-path','data-action','data-route','aria-controls','aria-label','title','onclick']})
  window.addEventListener('load',()=>refresh(),{once:true})
  window.addEventListener('pageshow',()=>refresh())
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})
  // Only retry during initial menu hydration.
  for(const ms of [250,1100,3500])setTimeout(()=>{if(!list.value.length)refresh()},ms)
  root.addEventListener('keydown',e=>{if(e.key==='Escape'&&!e.isComposing){if(workspace.current.value)term.value='';else choose('全部功能')}})
  return {refresh}
}
