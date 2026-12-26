import colors from './theme.css'
import login from './login.css'
import emblem from './njupt.svg'

const wiredForms=new WeakSet()
let trapTimer=0

export function isLoginPath(path){
  return /^\/xtgl\/login_slogin\.html(?:;[^/]*)?\/?$/i.test(path)
}

function isDecoyInput(input){
  if(input.getAttribute('name')||input.getAttribute('id'))return false
  if(input.classList.contains('form-control'))return false
  if(!/^(?:text|password)$/i.test(input.type))return false
  return input.hidden||input.matches('.hide,.hidden')||
    input.style.display==='none'||input.style.visibility==='hidden'
}

function releaseSchoolKeyTrap(){
  // login.js calls stopImmediatePropagation() on every keydown in #yhm/#mm/#yzm,
  // and jquery.events cancels Escape globally, blocking inline autofill menus.
  try{
    const page=typeof unsafeWindow==='undefined'?window:unsafeWindow
    const jq=page.jQuery
    if(typeof jq!=='function')return
    jq('#yhm,#mm,#yzm').off?.('keydown')
    jq(page.document).off?.('keydown.data-api')
  }catch{}
}

function scheduleKeyTrapRelease(){
  releaseSchoolKeyTrap()
  if(trapTimer)return
  trapTimer=window.setTimeout(()=>{
    trapTimer=0
    releaseSchoolKeyTrap()
  },0)
}

function wireEnterSubmit(form){
  if(wiredForms.has(form))return
  wiredForms.add(form)
  form.addEventListener('keydown',e=>{
    if(e.key!=='Enter'||e.defaultPrevented||e.isComposing)return
    if(e.target?.nodeType===1&&e.target.matches('#yhm,#mm,#yzm')){
      const submit=form.querySelector('#dl')
      if(submit&&!submit.disabled){
        e.preventDefault()
        submit.click()
      }
    }
  })
}

function repairAutofill(form){
  if(form.getAttribute('autocomplete')==='off')form.removeAttribute('autocomplete')
  for(const input of form.querySelectorAll('input')){
    if(isDecoyInput(input))input.remove()
  }
  // Keep #hidMm as type="hidden" so school RSA submission still writes and
  // posts both mm parameters while password managers ignore it completely.
  const hidMm=form.querySelector('input#hidMm')
  if(hidMm){
    if(hidMm.type!=='hidden')hidMm.type='hidden'
    if(hidMm.hasAttribute('autocomplete'))hidMm.removeAttribute('autocomplete')
    if(hidMm.style.display)hidMm.style.removeProperty('display')
  }
  const user=form.querySelector('input#yhm,input[name=yhm]:not([type=hidden])')
  if(user){
    if(user.getAttribute('autocomplete')!=='username')user.setAttribute('autocomplete','username')
    if(!user.hasAttribute('autocapitalize'))user.setAttribute('autocapitalize','none')
    if(!user.hasAttribute('spellcheck'))user.setAttribute('spellcheck','false')
    if(!user.hasAttribute('aria-label'))user.setAttribute('aria-label',user.getAttribute('placeholder')||'用户名')
  }
  const pass=form.querySelector('input#mm,input[name=mm]:not(#hidMm,[type=hidden])')
  if(pass){
    if(pass.hasAttribute('onfocus'))pass.removeAttribute('onfocus')
    try{if(pass.onfocus)pass.onfocus=null}catch{}
    if(pass.type!=='password')pass.type='password'
    if(pass.getAttribute('autocomplete')!=='current-password')pass.setAttribute('autocomplete','current-password')
    if(!pass.hasAttribute('aria-label'))pass.setAttribute('aria-label',pass.getAttribute('placeholder')||'密码')
  }
  for(const captcha of form.querySelectorAll('input#yzm,input#dlyzm,input[name=yzm]:not([type=hidden])')){
    if(captcha.getAttribute('autocomplete')!=='off')captcha.setAttribute('autocomplete','off')
  }
  wireEnterSubmit(form)
}

export function styleLogin(){
  if(document.contentType&&!/html/i.test(document.contentType))return
  const header=document.querySelector('.sl_log_top .logo_1')
  const form=document.querySelector('.sl_log_rt form')
  if(!header||!form)return
  if(!document.getElementById('ny-login-style')){
    const style=document.createElement('style')
    style.id='ny-login-style'
    style.textContent=colors+'\n'+login
    ;(document.head||document.documentElement).append(style)
    document.documentElement.setAttribute('data-ny-login','')
  }
  // School HTML hides body until jQuery ready after trailing scripts download,
  // making credential inputs 0x0 during initial password manager scans.
  if(document.body?.style.display==='none'){
    const appView=document.querySelector('#ydappsfbldlzt')?.value==='1'&&/zfsoft/i.test(navigator.userAgent)
    if(!appView)document.body.style.removeProperty('display')
  }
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
  if(title&&title.textContent!=='教务系统')title.textContent='教务系统'
  repairAutofill(form)
  if(document.readyState!=='loading')scheduleKeyTrapRelease()
}

export function installLoginEarly(){
  styleLogin()
  if(document.readyState==='loading'){
    const observer=new MutationObserver(()=>styleLogin())
    observer.observe(document,{childList:true,subtree:true})
    const settle=()=>{
      styleLogin()
      scheduleKeyTrapRelease()
    }
    document.addEventListener('DOMContentLoaded',settle,{once:true})
    window.addEventListener('load',()=>{
      observer.disconnect()
      settle()
    },{once:true})
  }
}
