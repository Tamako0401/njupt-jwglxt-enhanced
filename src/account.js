import {h,ref} from 'vue'
import {MiuixCard} from 'miuix-vue'

const clean=v=>String(v||'').replace(/\s+/g,' ').trim()
function details(){
  // Selector lists return the first element in document order. The navbar
  // usually comes before the actual student profile.
  const area=document.querySelector('#yhxxIndex .media-body')||
    document.querySelector('.index_grxx .media-body')||document.querySelector('.index_grxx')||
    document.querySelector('.user-profile,.profile,.personal-info,.user-card,.user-info')||document.querySelector('.navbar-right')
  const line=[...area?.querySelectorAll('p,.class-info,.department')||[]].map(n=>clean(n.textContent))
    .map(s=>s.match(/^(?:学院[：:]\s*)?(.{1,40}?(?:学院|研究院|学部|系))\s*(?:班级[：:]\s*)?([A-Za-z]{0,6}\d{4,10}(?:[-_][A-Za-z0-9]+)?班?)$/)).find(Boolean)
  const content=clean(area?.textContent)
  const field=(selectors,attr)=>{
    const el=area?.querySelector(selectors)||document.querySelector(selectors)
    return clean(el?.getAttribute(attr)||el?.value||el?.textContent)
  }
  const student=field('[data-student-name],.student-name,.realname,.user-name,.xm,#xm,.index_grxx .name,.media-heading,.index_grxx h4,.index_grxx h5','data-student-name').replace(/\s*(学生|教师)$/,'')||
    content.match(/(?:姓名[：: ]*)?([\u3400-\u9fff·]{2,8})\s*学生/)?.[1]||'个人信息'
  const college=line?.[1]||field('[data-college],.college,.college-name,.jgmc,.xymc,#jgmc,#xymc','data-college')||
    content.match(/([\u3400-\u9fff（）()·]{2,30}学院)/)?.[1]?.replace(/^.*学生/,'')||''
  const group=line?.[2]||field('[data-class-name],.class-name,.className,.bjmc,.bh_id,#bjmc,#className','data-class-name')||
    content.match(/(?:班级[：: ]*|学院\s*)([A-Za-z0-9\u3400-\u9fff()-]{3,24})/)?.[1]||''
  return {student,college,group}
}
function schoolPassword(){
  const controls=document.querySelectorAll(
    'a,button,[role=menuitem],[role=link],.navbar-right [onclick],.dropdown-menu [onclick],#xgmm,#btn_xgmm,#changePassword,#updatePassword'
  )
  return [...controls].find(node=>{
    if(node.closest('[disabled],.disabled,[aria-disabled=true],template,[inert],.modal,dialog,[role=dialog],.ui-dialog,.layui-layer'))return false
    if(node.matches('button:not([type=button])')&&node.form)return false
    if(/^(xgmm|btn_xgmm|changePassword|updatePassword)$/i.test(node.id))return true
    return [node.textContent,node.title,node.getAttribute('aria-label')].some(label=>
      /^(?:修改密码|密码修改|更改密码|修改口令|修改登录密码|changepassword)$/i.test(clean(label).replace(/\s/g,''))
    )
  })
}
function schoolLogout(){
  const candidates=document.querySelectorAll('.navbar a,.navbar button,.user-menu a,.navbar-right [onclick],.dropdown-menu a,.account a,#logout,#btn_logout,#btnLogout,.logout,a[href*="logout" i],a[href*="login_logout" i]')
  return [...candidates].find(n=>!n.matches('[disabled],.disabled,[aria-disabled=true]') &&
    (/^(?:退出|退出系统|退出登录|安全退出|注销|注销登录|注销系统|登出|log out|sign out)$/i.test(clean(n.textContent||n.title||n.getAttribute('aria-label'))) ||
     /^(?:logout|btn_logout|btnLogout)$/.test(n.id)||/\/(?:login_)?logout(?:\.html|[/?#]|$)/i.test(n.getAttribute('href')||'')))
}
export function accountButton(root,icon,photo){
  const open=ref(false),revision=ref(0)
  const watch=new MutationObserver(()=>{if(open.value)revision.value++})
  const watchAccount=()=>{
    watch.disconnect()
    if(open.value)watch.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['class','disabled','aria-disabled','title','aria-label']})
  }
  const close=()=>{open.value=false;watchAccount()}
  document.addEventListener('pointerdown',e=>{
    if(open.value&&!e.composedPath().includes(root.querySelector('.account-wrap')))close()
  },true)
  root.addEventListener('keydown',e=>{
    if(open.value&&e.key==='Escape'){
      e.preventDefault()
      e.stopImmediatePropagation()
      close()
      root.querySelector('.profile-button')?.focus()
    }
  },true)
  return ()=>{
    if(open.value)void revision.value
    const user=open.value?details():null
    const password=open.value?schoolPassword():null
    const exit=open.value?schoolLogout():null
    return h('div',{class:'account-wrap',onFocusout:event=>{
      if(event.relatedTarget && !event.currentTarget.contains(event.relatedTarget))close()
    }},[
      h('button',{class:'profile-button',type:'button','aria-label':'个人信息','aria-expanded':open.value,
        onClick:()=>{open.value=!open.value;watchAccount()}},photo.value?h('img',{alt:'个人头像',src:photo.value,onError:()=>photo.value=''}):icon('user',24)),
      open.value?h('div',{class:'account-pop',role:'region','aria-label':'个人信息'},[
        h(MiuixCard,{},()=>h('div',{class:'account-body'},[
          h('strong',user.student),
          h('dl',[h('dt','学院'),h('dd',user.college||'未提供'),h('dt','班级'),h('dd',user.group||'未提供')]),
          password?h('button',{type:'button',class:'change-password',onClick:()=>{
            const control=schoolPassword()
            if(control){close();control.click()}
          }},'修改密码'):null,
          h('button',{type:'button',class:'logout',disabled:!exit,title:exit?'退出登录':'当前页面未找到学校退出入口',onClick:()=>{
            const control=schoolLogout()
            if(control){close();control.click()}
          }},'退出登录')
        ]))
      ]):null
    ])
  }
}
