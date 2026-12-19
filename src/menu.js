export const menuRoots='nav,.navbar-nav,.navbar-collapse,#cdNav,#ul_cd,.nav-list,.nav_ul,.nav,.navbar,.menu-list,.top-menu,#menu,.menu,.mainnav,.main-nav,[role=menubar],[role=navigation],header [role=menu]'
const triggers='a,button,[role=menuitem],[onclick],[data-url],[data-href],[data-gnmkdm],[data-mkid],li,dd'
const sections='.dropdown-menu,[role=menu],.sub-menu,.submenu,.subnav,.nav-sub,.nav-child,.nav-second-level,.nav-menu,ul,ol,dl'
const bars=menuRoots
const compact=s=>(s||'').replace(/\s+/g,' ').trim()
function name(el){
  if(!el)return ''
  const direct=[...el.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join('')
  const raw=el.querySelector(sections)?direct:el.textContent
  return compact(raw)||compact(el.getAttribute('aria-label')||el.title||el.querySelector('img')?.alt)
}
function findGroups(){
  const groups=new Map()
  function add(group,box){
    group=compact(group).replace(/[▾▼⌄]$/,'').trim()
    if(!box || !group || group.length>42 || /退出|个人中心|注销|账号|账户|用户设置|切换角色/.test(group))return
    if(!groups.has(box))groups.set(box,group)
  }
  // Standard Bootstrap menus and Zhengfang's nested menu lists.
  for(const box of document.querySelectorAll('.dropdown-menu,'+bars.split(',').map(s=>s+' li > :is('+sections+')').join(','))){
    if(box.parentElement.closest('.dropdown-menu,[role=menu],.navbar-right,.user-info,.user-menu,.navbar-user,.profile,.account'))continue
    const owner=box.parentElement
    const toggle=owner.querySelector(':scope > .dropdown-toggle,:scope > a,:scope > button,:scope > span')||box.previousElementSibling
    if(!toggle || box.contains(toggle) || !owner.closest(bars) && !toggle.matches('.dropdown-toggle,[aria-controls]'))continue
    if([...groups.keys()].some(p=>p.contains(box)))continue
    add(name(toggle),box)
  }
  // Variations with div wrappers or an aria-controls link to a detached popup.
  for(const toggle of document.querySelectorAll('a,button,dt,span,[aria-controls],.dropdown-toggle')){
    const title=name(toggle).replace(/\s/g,'')
    if(!title||!toggle.matches('[aria-controls],.dropdown-toggle,[aria-haspopup=true]') && !toggle.closest(bars))continue
    let holder=toggle
    let box=document.getElementById(toggle.getAttribute('aria-controls')||'')
    for(let i=0;!box && holder && i<3;i++,holder=holder.parentElement){
      const next=holder.nextElementSibling
      if(next && (next.matches(sections) || next.matches('div,dd') && next.querySelector(triggers) && !next.querySelector('.dropdown-toggle')))box=next
      if(holder.matches('li,.dropdown'))break
    }
    if(box && ![...groups.keys()].some(b=>box.contains(b)||b.contains(box)))add(title,box)
  }
  return groups
}
export function scan(){
  const groups=findGroups(),items=[],counts=new Map(),seen=new Set()
  for(const [box,group] of groups){
    const rows=[]
    for(const node of box.querySelectorAll(triggers)){
      if(blocked(node,box)||node.matches('.dropdown-toggle,[aria-haspopup=true]'))continue
      if(node.matches('li,dd') && node.querySelector(triggers+',[data-route],[data-path],[data-action],[role=link]'))continue
      if(node.matches('li,dd') && node.style.display==='none')continue
      if(node.closest('li[hidden],li.disabled') || node.closest('li')?.style.display==='none')continue
      if(node.querySelector(sections) || node.nextElementSibling?.matches(sections))continue
      if(node.matches('[onclick],[data-url],[data-href],[data-gnmkdm],[data-mkid]') && !node.matches('a,button') && node.querySelector('a,button'))continue
      if(node.parentElement.closest('a,button,[role=menuitem]:not(li)') && box.contains(node.parentElement.closest('a,button,[role=menuitem]:not(li)')))continue
      const title=name(node)
      if(!title||/^(退出|安全退出|注销|切换角色|修改密码|返回首页|退出登录)$/.test(title))continue
      if(rows.some(r=>node.contains(r.node)||r.node.contains(node)))continue
      let trail=[]
      for(let p=node.parentElement;p && p!==box;p=p.parentElement){
        if(p.matches(sections) && p.previousElementSibling)trail.unshift(name(p.previousElementSibling))
      }
      const path=[group,...trail.filter(Boolean)].join(' / ')
      const id=JSON.stringify([path,title])
      const i=rows.filter(r=>r.id===id).length
      rows.push({title,node,group,path,id,key:id+'#'+i})
    }
    // A responsive navbar can have separate desktop and phone copies.
    const signature=JSON.stringify([group,rows.map(r=>[r.key,r.node.getAttribute('href'),r.node.getAttribute('data-url'),r.node.getAttribute('data-gnmkdm'),r.node.getAttribute('onclick')])])
    for(const row of rows)seen.add(row.node)
    if(!counts.has(signature)){
      counts.set(signature,rows.length)
      items.push(...rows)
    }
  }
  // Also cover single-level links, menus without the standard Bootstrap wrapper,
  // and shortcuts shown only in the personal applications grid.
  const nav=menuRoots
  const controls='a,button,[role=menuitem],[data-url],[data-href],[data-gnmkdm],[data-mkid],[onclick]'
  const missed=[],sources=new Set(document.querySelectorAll(nav))
  const apps='.index_wdyy,.index_wdyy_box,[data-nyapps],#wdyy'
  for(const item of document.querySelectorAll(apps))sources.add(item)
  for(const title of document.querySelectorAll('h2,h3,h4,h5,.title,.panel-title,strong,b')){
    if(name(title)!=='我的应用')continue
    for(let p=title.parentElement;p&&p!==document.body;p=p.parentElement){
      if(p.querySelector('nav,.navbar,form'))break
      if(p.querySelectorAll(controls).length>=3){sources.add(p);break}
    }
  }
  for(const source of sources){
    const personal=!source.matches(nav)
    for(const node of source.querySelectorAll(controls)){
      if(seen.has(node) || node.closest('.navbar-right,.user-menu,.account,.profile,.navbar-user,.user-info') || node.querySelector(controls) || !source.contains(node))continue
      const box=node.parentElement?.closest(sections)
      if(blocked(node,box)||node.querySelector(sections)||node.nextElementSibling?.matches(sections)||node.matches('[aria-haspopup=true],.dropdown-toggle,[data-toggle=dropdown]'))continue
      const title=name(node)
      if(!title||title.length>95||/^(首页|注销|登出|切换角色|退出.*|安全退出|个人中心|修改密码|帮助|返回首页|设置|更多|语言切换|English|中文)$/.test(title))continue
      if(items.some(r=>r.node.contains(node)||node.contains(r.node)))continue
      if(personal&&items.some(r=>r.title===title))continue
      let chain=[]
      for(let p=node.parentElement;p&&p!==source;p=p.parentElement){
        if(p.matches(sections)){
          const t=name(p.previousElementSibling)
          if(t && t!==title && t.length<36)chain.unshift(t)
        }
      }
      const group=personal?'我的应用':chain[0]||'其他功能'
      const path=chain.length?chain.join(' / '):group
      const id=JSON.stringify([path,title])
      const key=id+'#'+items.filter(r=>r.id===id).length
      items.push({title,node,group,path,id,key})
      seen.add(node)
    }
  }
  // Independent audit: inspect actionable leaves beyond those our normal parser understands.
  const candidates=new Set()
  for(const root of [...sources,...groups.keys()]){
    for(const el of root.querySelectorAll('a,button,[role=menuitem],[role=link],[tabindex],[onclick],[data-url],[data-href],[data-route],[data-path],[data-action],[data-gnmkdm],[data-menu-id],li,dd')){
      if(el.closest('.navbar-right,.account,.profile,.user-info,.user-menu,.navbar-user,.navbar-brand,.dropdown-header,.divider,.navbar-toggle,.caret,.brand,template,[inert]'))continue
      if(blocked(el,el.parentElement?.closest(sections)) || el.matches('[disabled],.disabled,[aria-disabled=true]'))continue
      if(el.matches('.dropdown-toggle,[aria-haspopup=true],[data-toggle=dropdown]')||el.querySelector(sections)||el.nextElementSibling?.matches(sections))continue
      if(el.matches('li,dd') && el.querySelector('a,button,[role=menuitem],[role=link],[data-action],[data-route],[data-path]'))continue
      if(el.matches('li,dd') && !el.closest('.dropdown-menu,[role=menu]') && !el.matches('[onclick],[data-url]'))continue
      if(el.matches('[tabindex="-1"]') && !el.matches('a,button,[role=menuitem],[role=link],[onclick]'))continue
      if(seen.has(el)||[...seen].some(n=>n.contains(el)||el.contains(n)))continue
      const t=name(el)
      if(/^(首页|主页|设置|帮助|更多|切换角色|退出.*|注销|安全退出|个人中心|修改密码|返回首页|语言切换|English|中文)$/.test(t))continue
      if(t&&items.some(r=>r.title===t)&&!el.closest('.dropdown-menu'))continue
      if(!t && !el.matches('a[href],button,[role=menuitem],[data-url]'))continue
      candidates.add(t||'未命名菜单项')
    }
  }
  missed.push(...candidates)
  return {items,missed:[...new Set(missed)],boxes:[...groups.keys()],groups:[...new Set(items.map(x=>x.group))]}
}
function blocked(n,box){
  // The site logo, navigation toggle and the app settings icon are page controls, not menu entries.
  if(n.closest('.navbar-brand,.navbar-toggle,#wdyy_szbtn'))return true
  if(n.closest('template,[inert],.disabled,[disabled],[aria-disabled=true],.divider,.dropdown-header'))return true
  for(let p=n;p&&p!==box;p=p.parentElement){
    if(p.matches('[hidden],.hide,.hidden')||p.style.display==='none')return true
  }
  return false
}
