import './prototype-guard.js'
import {sitePath,unrelatedVPN} from './site.js'

import skin from './school.css'
import pages from './pages.css'
import {scan,menuRoots} from './menu.js'

const read=(k,d)=>{try{return typeof GM_getValue==='function'?GM_getValue(k,d):d}catch{return d}}
const save=(k,v)=>{try{if(typeof GM_setValue==='function')GM_setValue(k,v)}catch{}}
const topLevel=window.top===window
const isHome=()=>/\/xtgl\/index_initMenu(?:\.(?:html?|jsp|do|action))?\/?$/i.test(sitePath(location)) ||
  /^(?:\/|\/xtgl\/index[^/]*|\/index[^/]*)$/i.test(sitePath(location)) && !!document.querySelector(menuRoots)
const isLogin=()=>/\/xtgl\/login_slogin(?:\.(?:html?|jsp|do|action))?\/?$/i.test(sitePath(location)) ||
  /^(?:\/|\/xtgl\/?)$/i.test(sitePath(location)) && !!document.querySelector('form[action*="login_slogin" i],.sl_log_rt #dl')
function start(){
  if(unrelatedVPN)return
  if(!topLevel && ['ny-week-source','ny-gpa-source'].includes(window.name))return
  const page=document.documentElement
  const path=sitePath(location)
  const login=isLogin()
  if(!page || !document.body || document.getElementById('njupt-miuix') || !/html/i.test(document.contentType) ||
    (!login && /login|logout|\/cas\/|\/sso\/|print|previewpdf/i.test(path)))return
  const home=!login&&isHome()
  const retake=!login&&!home&&/重修报名|\/cxbm\//i.test(document.title+' '+location.pathname)
  page.toggleAttribute('data-ny-retake',retake)
  const style=document.createElement('style')
  style.textContent=skin+'\n'+pages
  ;(document.head||page).appendChild(style)
  page.setAttribute('data-nymx','on')
  const host=document.createElement('div')
  host.id='njupt-miuix'
  const root=host.attachShadow({mode:'open'})
  document.body.insertBefore(host,document.body.firstChild)
  function fallback(){
    page.removeAttribute('data-nyhome')
    for(const n of document.querySelectorAll('[data-ny-replaced]'))n.removeAttribute('data-ny-replaced')
    const bar=document.createElement('div')
    bar.style.cssText='background:#eaf3ff;color:#1456ab;padding:14px 24px;font:16px system-ui'
    bar.textContent='南邮教务 · '+(home?'功能导航':document.title)
    root.replaceChildren(bar)
    if(home){
      const draw=()=>{
        const nav=document.createElement('div')
        nav.style.cssText='display:flex;gap:8px;flex-wrap:wrap;padding:16px;background:#f5f7fb'
        for(const row of scan().items){
          const btn=document.createElement('button')
          btn.type='button'
          btn.textContent=row.title
          btn.style.cssText='padding:10px 14px;border:none;border-radius:14px;color:#1858a8;background:white;cursor:pointer'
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
    const notice=login?null:require('./disclaimer.js').usageNotice(root,read,save)
    if(login)require('./login.js').mountLogin({root,host})
    else if(home)require('./panel.js').mount({root,read,save,scan,notice})
    else require('./business.js').mountBusiness({root,topLevel})
    if(!root.querySelector('h1,.ribbon') && (home||topLevel))fallback()
    if(!home&&!login){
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
    if(!login)require('./grid-fit.js').installGridFit()
    require('./dialogs.js').installDialogs()
    if(!home&&!login)require('./application-layout.js').installApplicationLayout()
    if(!login)require('./charts.js').installCharts()
  }catch(err){
    console.warn('[南邮教务] 组件加载失败，已启用基础样式',err.name,err.message)
    if(login){page.removeAttribute('data-nylogin');page.removeAttribute('data-nymx');style.remove();host.remove();return}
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
