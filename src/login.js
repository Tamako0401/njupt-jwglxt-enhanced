import {createApp,h,ref} from 'vue'
import {icon,theme} from './panel.js'
import loginCSS from './login.css'

const modal='.modal,.ui-dialog,.modal-backdrop,.ui-widget-overlay,.layui-layer,.layui-layer-shade,.bootbox,.popover,.dropdown-menu,.datepicker,.select2-container--open,.sweet-alert,.sweet-overlay,.swal2-container,.swal-overlay,.jconfirm,[role=alertdialog],[role=dialog],dialog,.toast,.alert,.tooltip,.layui-laydate,.ui-datepicker,.dropdown-backdrop'
const ignore='script,style,link,meta,noscript,template,input[type=hidden]'
const footerSelector='#footerID,.footer,.footer_jw,.footer_index'

const shellCSS=`
:host{display:block;min-height:100vh;min-height:100dvh;box-sizing:border-box}
.ny-login-stage{
 min-height:100vh;min-height:100dvh;width:100%;box-sizing:border-box;
 display:flex;flex-direction:column;align-items:center;justify-content:center;
 gap:18px;padding:clamp(16px,3.6vh,40px) clamp(14px,4vw,44px)
}
.ny-login-card{
 width:min(880px,100%);box-sizing:border-box;padding:12px;border-radius:32px;
 background:var(--ny-login-card,#fff);border:1px solid var(--ny-login-card-line,transparent);
 box-shadow:var(--ny-login-card-shadow,0 18px 52px #14264410);
 display:grid;grid-template-columns:minmax(280px,1.06fr) minmax(300px,1fr);
 align-items:stretch;gap:8px
}
.ny-login-aside,.ny-login-main{min-width:0;display:flex;flex-direction:column}
.ny-login-main{justify-content:center}
.ny-login-foot{width:min(880px,100%)}
@media(max-width:820px){
 .ny-login-stage{padding:14px 12px 20px;gap:14px}
 .ny-login-card{grid-template-columns:minmax(0,1fr);width:min(440px,100%);padding:10px;border-radius:28px;gap:2px}
 .ny-login-foot{width:min(440px,100%)}
}
`

const brandCSS=`
:host{all:initial;display:block;height:100%}
*{box-sizing:border-box}
.ny-login-brand{
 --brand-bg:linear-gradient(155deg,#eaf2ff 0%,#f4f7fd 100%);
 --brand-ink:#181b22;
 --brand-sub:#5e697a;
 --brand-accent:#166be8;
 --brand-pill:#ffffffb8;
 --brand-pill-line:#ffffffcc;
 --brand-dot:#12a16b;
 height:100%;border-radius:22px;padding:32px 30px;background:var(--brand-bg);color:var(--brand-ink);
 font:14px/1.55 "MiSans","HarmonyOS Sans SC","Microsoft YaHei","PingFang SC",system-ui,sans-serif;
 display:flex;flex-direction:column;justify-content:space-between;gap:22px
}
.ny-login-brand.m-theme-dark{
 --brand-bg:linear-gradient(155deg,#222b3c 0%,#191b22 100%);
 --brand-ink:#f4f6fb;
 --brand-sub:#a3adbd;
 --brand-accent:#80b6ff;
 --brand-pill:#ffffff0d;
 --brand-pill-line:#ffffff12;
 --brand-dot:#2fd08f
}
.brand-head{display:flex;align-items:center;gap:13px}
.brand-mark{
 flex:none;width:46px;height:46px;border-radius:15px;display:grid;place-items:center;color:#fff;
 background:linear-gradient(140deg,#57acff,#1265f9);box-shadow:0 6px 16px #2374ff33
}
.brand-title{display:flex;flex-direction:column;gap:2px;min-width:0}
.brand-title strong{font-size:18px;font-weight:650;line-height:1.25;letter-spacing:-.2px}
.brand-title small{font-size:12px;color:var(--brand-sub);letter-spacing:.6px}
.brand-hero h1{
 margin:18px 0 9px;font-size:24px;line-height:1.34;font-weight:650;letter-spacing:-.35px;
 color:var(--brand-ink);overflow-wrap:anywhere
}
.brand-hero p{margin:0;color:var(--brand-sub);font-size:13.5px;line-height:1.62}
.brand-features{display:grid;gap:10px}
.feature{
 display:flex;align-items:center;gap:12px;padding:11px 13px;border-radius:16px;
 background:var(--brand-pill);border:1px solid var(--brand-pill-line)
}
.feature i{
 flex:none;width:36px;height:36px;border-radius:12px;display:grid;place-items:center;
 background:color-mix(in srgb,currentColor 13%,transparent)
}
.feature i.cal{color:#277ff7}
.feature i.score{color:#9062ed}
.feature i.form{color:#0ca887}
.feature div{min-width:0;display:flex;flex-direction:column;gap:1px}
.feature b{font-size:14px;font-weight:600;line-height:1.35;color:var(--brand-ink)}
.feature span{font-size:12.5px;line-height:1.4;color:var(--brand-sub)}
.brand-meta{
 display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;
 font-size:12px;color:var(--brand-sub)
}
.conn-badge{
 display:inline-flex;align-items:center;gap:6px;padding:5px 11px;border-radius:999px;
 background:var(--brand-pill);color:var(--brand-ink);font-weight:550
}
.conn-badge::before{
 content:"";width:7px;height:7px;border-radius:50%;background:var(--brand-dot)
}
@media(max-width:820px){
 .ny-login-brand{padding:20px 20px 18px;border-radius:20px;gap:12px}
 .brand-hero h1{margin:12px 0 4px;font-size:20px}
 .brand-features,.brand-meta .safe-note{display:none}
}
`

const features=[
  ['cal','课程周历与导出','自动匹配教学周，支持周历、日程与单页 PDF'],
  ['score','成绩统计与核对','卡片与排序视图，自动排除全校任选课'],
  ['form','选课、教室与评价','保留学校原表单校验、加密与提交流程']
]

function readSchoolTitle(){
  const raw=(document.getElementById('xtmc')?.textContent||document.title||'').replace(/\s+/g,' ').trim()
  return raw||'南京邮电大学教务管理系统'
}

export function mountLogin({root,host}){
  const page=document.documentElement
  page.dataset.nylogin=''
  if(document.getElementById('ydappsfbldlzt')?.value==='1'&&/zfsoft/i.test(navigator.userAgent)){
    page.dataset.nyZfapp=''
  }else{
    page.removeAttribute('data-ny-zfapp')
  }

  const pageStyle=document.createElement('style')
  pageStyle.textContent=loginCSS
  ;(document.head||page).appendChild(pageStyle)

  // Project the school's original login container and form in place via slots.
  // Never clone inputs, intercept password values or alter document.forms[0].
  const body=document.body
  const priorFocus=document.activeElement
  const slotFor=n=>{
    if(n===host)return 'brand'
    if(n.matches(modal))return 'overlays'
    if(n.matches(footerSelector))return 'footer'
    return ''
  }
  function assign(n){
    if(n.nodeType!==1||n.matches(ignore))return
    const slot=slotFor(n)
    if(slot&&n.slot!==slot)n.slot=slot
    else if(!slot&&n.hasAttribute('slot'))n.removeAttribute('slot')
  }
  if(!body.shadowRoot&&body.attachShadow){
    try{
      const shell=body.attachShadow({mode:'open'})
      const local=document.createElement('style')
      local.textContent=shellCSS
      const stage=document.createElement('div')
      stage.className='ny-login-stage'
      const card=document.createElement('div')
      card.className='ny-login-card'
      const aside=document.createElement('div')
      aside.className='ny-login-aside'
      const brandSlot=document.createElement('slot')
      brandSlot.name='brand'
      aside.appendChild(brandSlot)
      const main=document.createElement('div')
      main.className='ny-login-main'
      main.appendChild(document.createElement('slot'))
      card.append(aside,main)
      const foot=document.createElement('div')
      foot.className='ny-login-foot'
      const footerSlot=document.createElement('slot')
      footerSlot.name='footer'
      foot.appendChild(footerSlot)
      stage.append(card,foot)
      const overlays=document.createElement('slot')
      overlays.name='overlays'
      shell.append(local,stage,overlays)
      for(const n of body.children)assign(n)
    }catch{
      page.dataset.nyLoginShell='flow'
    }
  }else{
    page.dataset.nyLoginShell='flow'
  }
  if(priorFocus&&priorFocus!==body&&priorFocus.isConnected&&document.activeElement!==priorFocus){
    try{priorFocus.focus({preventScroll:true})}catch{}
  }

  const slotObserver=new MutationObserver(changes=>{
    for(const r of changes){
      if(r.type==='attributes'){
        if(r.target.parentElement===body)assign(r.target)
      }else{
        for(const n of r.addedNodes)if(n.nodeType===1&&n.parentElement===body)assign(n)
      }
    }
  })
  slotObserver.observe(body,{childList:true,subtree:true,attributes:true,attributeFilter:['class','role']})

  const shadowStyle=document.createElement('style')
  shadowStyle.textContent=theme.replaceAll(':root',':host')+'\n'+brandCSS
  const target=document.createElement('div')
  root.append(shadowStyle,target)

  const dark=matchMedia('(prefers-color-scheme: dark)')
  const isDark=ref(dark.matches)
  dark.addEventListener('change',e=>{isDark.value=e.matches})

  const heading=ref(readSchoolTitle())
  const xtmc=document.getElementById('xtmc')
  if(xtmc){
    const titleObserver=new MutationObserver(()=>{heading.value=readSchoolTitle()})
    titleObserver.observe(xtmc,{childList:true,subtree:true,characterData:true})
  }
  window.addEventListener('load',()=>{heading.value=readSchoolTitle()},{once:true})

  const connection=location.hostname==='vpn.njupt.edu.cn'?'WebVPN 教务通道':
    location.hostname==='jwglxt.njupt.edu.cn'?'校内教务直连':'教务系统登录'

  createApp({
    render(){
      return h('div',{class:['ny-login-brand',{'m-theme-dark':isDark.value}]},[
        h('div',{class:'brand-top'},[
          h('div',{class:'brand-head'},[
            h('i',{class:'brand-mark'},icon('cap',25)),
            h('div',{class:'brand-title'},[
              h('strong','南邮教务 · Miuix'),
              h('small','南京邮电大学')
            ])
          ]),
          h('div',{class:'brand-hero'},[
            h('h1',heading.value),
            h('p','使用教务系统账号登录；首次使用请按学校要求初始化密码，也可通过智慧校园统一身份认证进入。')
          ])
        ]),
        h('div',{class:'brand-features'},features.map(([glyph,name,desc])=>
          h('div',{class:'feature',key:name},[
            h('i',{class:glyph},icon(glyph,19)),
            h('div',[h('b',name),h('span',desc)])
          ])
        )),
        h('div',{class:'brand-meta'},[
          h('span',{class:'conn-badge'},connection),
          h('span',{class:'safe-note'},'原表单加密直连 · 脚本不读取密码')
        ])
      ])
    }
  }).mount(target)
}
