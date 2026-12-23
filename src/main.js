import {guardRestore} from './prototype-guard.js'
import {schoolSite,sitePath,unrelatedVPN} from './site.js'

import colors from './theme.css'
import login from './login.css'
import emblem from './njupt.svg'
import skin from './school.css'
import pages from './pages.css'
import {scan,menuRoots} from './menu.js'

const read=(k,d)=>{try{return typeof GM_getValue==='function'?GM_getValue(k,d):d}catch{return d}}
const save=(k,v)=>{try{if(typeof GM_setValue==='function')GM_setValue(k,v)}catch{}}
const topLevel=window.top===window
const isHome=()=>/\/xtgl\/index_initMenu(?:\.(?:html?|jsp|do|action))?\/?$/i.test(sitePath(location)) ||
  /^(?:\/|\/xtgl\/index[^/]*|\/index[^/]*)$/i.test(sitePath(location)) && !!document.querySelector(menuRoots)
function specialPage(path){
  if(/^\/kwgl\/kscx_cxXsksxxIndex\.html\/?$/i.test(path)&&document.querySelector('#isXs')?.value!=='false'&&document.querySelector('#bodyContainer #tabGrid'))return 'exam'
  if(/^\/xsxy\/xsxyqk_cxXsxyqkIndex2?\.html\/?$/i.test(path)&&document.querySelector('#bodyContainer :is(ul.treeview,#information)'))return 'study'
}

function mountSpecial(kind,page,style){
  const host=document.createElement('div')
  host.id=`ny-${kind}-view-host`
  document.body.prepend(host)
  try{
    style.textContent+='\n'+require('./special-page.css')
    page.dataset.nybiz=kind
    if(topLevel)page.setAttribute('data-ny-special-nav','')
    if(kind==='exam')require('./exam-view.js').mountExamView({host})
    else require('./study-view.js').mountStudyView({host})
    page.setAttribute(`data-ny-${kind}-page`,'on')
    require('./dialogs.js').installDialogs()
  }catch(err){
    host.remove()
    page.removeAttribute('data-ny-special-nav')
    page.removeAttribute(`data-ny-${kind}-page`)
    console.warn('[教务系统] 保留学校原页面',err)
  }
}

function styleLogin(){
  const header=document.querySelector('.sl_log_top .logo_1')
  if(!header||!document.querySelector('.sl_log_rt form')||document.getElementById('ny-login-style'))return
  const style=document.createElement('style')
  style.id='ny-login-style'
  style.textContent=colors+'\n'+login
  document.head.append(style)
  document.documentElement.setAttribute('data-ny-login','')
  const logo=header.querySelector('img')
  const title=header.querySelector('#xtmc')
  if(logo){
    const badge=document.createElement('span')
    badge.className='ny-emblem'
    badge.setAttribute('role','img')
    badge.setAttribute('aria-label','南京邮电大学')
    badge.innerHTML=emblem
    logo.replaceWith(badge)
  }
  if(title)title.textContent='教务系统'
}
function start(){
  if(unrelatedVPN||!document.body||!/html/i.test(document.contentType))return
  if(!topLevel&&['ny-week-source','ny-gpa-source','ny-menu-source'].includes(window.name))return
  const path=sitePath(location)
  if(schoolSite&&/^\/xtgl\/login_slogin\.html\/?$/i.test(path))return styleLogin()
  if(/login|logout|\/cas\/|\/sso\/|print|previewpdf/i.test(path))return
  guardRestore()
  const page=document.documentElement
  if(document.querySelector('#njupt-miuix,#ny-exam-view-host,#ny-study-view-host'))return
  const home=isHome()
  const retake=!home&&/重修报名|\/cxbm\//i.test(document.title+' '+location.pathname)
  page.toggleAttribute('data-ny-retake',retake)
  const style=document.createElement('style')
  style.textContent=colors+'\n'+skin+'\n'+pages
  ;(document.head||page).appendChild(style)
  page.setAttribute('data-nymx','on')
  const kind=specialPage(path)
  if(kind)return mountSpecial(kind,page,style)
  const host=document.createElement('div')
  host.id='njupt-miuix'
  const root=host.attachShadow({mode:'open'})
  document.body.insertBefore(host,document.body.firstChild)
  function fallback(){
    page.removeAttribute('data-nyhome')
    for(const n of document.querySelectorAll('[data-ny-replaced]'))n.removeAttribute('data-ny-replaced')
    const bar=document.createElement('div')
    bar.style.cssText='background:var(--ny-tint);color:var(--ny-blue);padding:14px 24px;font:16px system-ui'
    bar.textContent='教务系统 · '+(home?'功能导航':document.title)
    root.replaceChildren(bar)
    if(home){
      const draw=()=>{
        const nav=document.createElement('div')
        nav.style.cssText='display:flex;gap:8px;flex-wrap:wrap;padding:16px;background:var(--ny-bg)'
        for(const row of scan().items){
          const btn=document.createElement('button')
          btn.type='button'
          btn.textContent=row.title
          btn.style.cssText='padding:10px 14px;border:none;border-radius:14px;color:var(--ny-blue);background:var(--ny-surface);cursor:pointer'
          btn.addEventListener('click',()=>row.node.click())
          nav.appendChild(btn)
        }
        root.replaceChildren(bar,nav)
      }
      draw()
      window.addEventListener('load',draw,{once:true})
    }
  }
  try{
    const notice=require('./disclaimer.js').usageNotice(root,read,save)
    if(home)require('./panel.js').mount({root,read,save,scan,notice})
    else require('./business.js').mountBusiness({root,topLevel})
    if(!root.querySelector('h1,.ribbon') && (home||topLevel))fallback()
    if(!home){
      require('./shell.js').install(host)
      require('./table-layout.js').installTableLayout()
      require('./results-loader.js').installResultLoading(page.dataset.nybiz)
      require('./choices.js').installChoices()
      if(retake){
        require('./selection.js').installSelection(true)
      }else if(page.dataset.nybiz==='course'||document.querySelector('.right_table_head,.selected-courses,[data-selected-courses]')){
        require('./selection.js').installSelection()
        require('./enrollment.js').installEnrollment()
      }
    }
    require('./grid-fit.js').installGridFit()
    require('./dialogs.js').installDialogs()
    if(!home)require('./application-layout.js').installApplicationLayout()
    require('./charts.js').installCharts()
  }catch(err){
    console.warn('[南邮教务] 组件加载失败，已启用基础样式',err.name,err.message)
    fallback()
  }
  // A portal page may replace the whole body after the first render.
  const oldBody=document.body
  const keep=new MutationObserver(()=>{
    if(!document.body)return
    if(document.body!==oldBody){keep.disconnect();start();return}
    if(!host.isConnected)document.body.insertBefore(host,document.body.firstChild)
    if(!style.isConnected)(document.head||page).appendChild(style)
  })
  keep.observe(page,{childList:true})
  keep.observe(document.body,{childList:true})
}
if(document.readyState==='loading'||!document.body)document.addEventListener('DOMContentLoaded',start,{once:true})
else start()
window.addEventListener('load',start,{once:true})
