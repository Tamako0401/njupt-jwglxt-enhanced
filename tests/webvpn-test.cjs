const fs=require('node:fs'),assert=require('node:assert/strict')
const {chromium}=require(process.env.PW_PATH||'playwright')
const {page:grades,course}=require('./results-fixture.cjs')
const {profile}=require('./query-fixture.cjs')
const js=fs.readFileSync('../dist/njupt-miuix.user.js','utf8')
const root='https://vpn.njupt.edu.cn:8443/http/webvpn35f994eca13c99939dc072124de9e7e8d058298921ede2bb096b0d45fab5cbe1'
const {origin,pathname:base}=new URL(root)
const menu='/xtgl/index_initMenu.html'
const loginPath='/xtgl/login_slogin.html'
const logoutPath='/xtgl/login_logout.html'
const score='/cjcx/cjcx_cxDgXscj.html'
const weekly='/kbcx/xskbcxZccx_cxXskbcxIndex.html'
const personal='/kbcx/xskbcx_cxXskbcxIndex.html'
const pattern=js.match(/^\/\/ @include\s+\/(.+)\/$/m)
assert(pattern)
const include=new RegExp(pattern[1])
const ignored=[origin+'/login',root+'00'+menu,root.replace(':8443','')+menu,origin+'/http/webvpnother'+menu]
for(const url of [root,root+'/',root+'?x=1',root+menu+'?jsdm=xs#',root+weekly])assert(include.test(url))
for(const url of ignored)assert(!include.test(url))
const home=links=>'<!doctype html><html lang="zh"><head><title>教务管理系统</title></head><body><nav><ul class="navbar-nav"><li><a class="dropdown-toggle">信息查询</a><ul class="dropdown-menu">'+links+'</ul></li></ul></nav></body></html>'
const link=(name,path)=>'<li><a href="'+path+'">'+name+'</a></li>'
const gradesMenu=home('<li><a onclick="clickMenu(\'N42\',\''+base+score+'?test=1\',\'学生成绩查询\')">学生成绩查询</a></li>')
const loginHTML='<!doctype html><html lang="zh-CN"><head><title>教学管理信息服务平台</title></head><body style="background:#fafafa; display: none;"><div class="container container_1170"><div class="row sl_log_top"><div class="col-sm-8 logo_1"><span id="xtmc">南京邮电大学教务管理系统</span></div></div><div class="row sl_log_bor4"><div class="col-sm-8 hidden-xs sl_log_lf slideShow"><img class="img-responsive" src="data:image/gif;base64,R0lGODlhAQABAAAAACw="></div><div class="col-sm-4 sl_log_rt"><form class="form-horizontal" role="form" action="'+base+loginPath+'" method="post"><div class="tab-content"><div id="home" class="tab-pane in active"><h5>用户登录</h5><p style="display: none;" id="tips" class="bg_danger sl_danger"></p><div class="form-group"><div class="input-group"><div class="input-group-addon"></div><input type="text" class="form-control" name="yhm" id="yhm" placeholder="用户名"></div></div><div class="form-group"><div class="input-group"><div class="input-group-addon"></div><input type="password" name="mm" id="hidMm" style="display:none"><input type="text" class="form-control" name="mm" id="mm" placeholder="密码"></div></div><div class="form-group"><button type="button" class="btn btn-primary btn-block" id="dl">登 录</button></div></div></div></form></div></div></div><div id="footerID" class="footer"><p>版权所有 正方软件股份有限公司</p></div></body></html>'
;(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined)})
 try{
  const p=await browser.newPage({viewport:{width:1550,height:960}})
  p.setDefaultTimeout(4800)
  const requests=[],errors=[]
  let dashboard=home(link('考试信息查询','/exam?from=home')+link('查询空闲教室',root+'/room')+link('教师课表查询','http://jwglxt.njupt.edu.cn/lecturer')+link('学生课表查询（按周次）',weekly))
  p.on('pageerror',e=>errors.push(e.message))
  await p.route('**/*',r=>{
   const url=new URL(r.request().url())
   requests.push(url)
   const path=url.pathname.slice(base.length)
   const body=path==='/profile'?profile:path==='/courses'?course():path===score?grades(false):path===loginPath?loginHTML:path===menu||!path?dashboard:'<html><title>教务信息</title><body>示例</body></html>'
   return r.fulfill({contentType:'text/html; charset=utf-8',body})
  })
  const load=async url=>{
   await p.goto(url)
   await p.addScriptTag({content:js})
  }
  for(const url of [...ignored,root+logoutPath]){
   await load(url)
   assert.equal(await p.locator('#njupt-miuix').count(),0)
  }
  requests.length=0
  await load(root+loginPath)
  await p.locator('#njupt-miuix .ny-login-brand').waitFor()
  assert.equal(await p.locator('html').getAttribute('data-nylogin'),'')
  assert.equal(await p.locator('#njupt-miuix .conn-badge').innerText(),'WebVPN 教务通道')
  assert.equal(await p.locator('dialog').count(),0)
  assert(await p.locator('#yhm').isVisible())
  assert(await p.locator('#dl').isVisible())
  assert.equal(requests.filter(u=>u.protocol.startsWith('http')).length,1)
  requests.length=0
  await load(root)
  await p.getByText('我已知晓').click()
  assert.equal(await p.locator('html').getAttribute('data-nyhome'),'desk')
  await p.waitForTimeout(260)
  assert(requests.some(u=>u.pathname===base+weekly))
  for(const [title,path] of [['考试信息查询','/exam?from=home'],['查询空闲教室','/room'],['教师课表查询','/lecturer']]){
   await p.locator('#njupt-miuix .link').filter({hasText:title}).click()
   assert.equal(await p.locator('iframe.work-frame:visible').getAttribute('src'),root+path)
   await p.locator('.navitem').first().click()
  }
  dashboard=home(link('个人课表查询',base+personal+'?term=3'))
  await load(root+menu+'?jsdm=xs')
  await p.waitForTimeout(300)
  assert(requests.some(u=>u.pathname===base+personal&&u.searchParams.get('term')==='3'))
  dashboard=gradesMenu
  await load(root+'/courses')
  await p.locator('[data-ny-catalog-row]').nth(9).waitFor()
  assert.equal(await p.locator('.grade-summary,.gpa-main,.grade-unavailable,iframe[name=ny-gpa-source]').count(),0)
  assert(!requests.some(u=>u.pathname===base+score||u.pathname===base+menu&&!u.search))
  await load(root+'/profile')
  await p.locator('.gpa-main strong').waitFor()
  await p.getByText('选课信息',{exact:true}).click()
  await p.locator('#ckXkTabGrid tr.jqgrow:visible').nth(2).waitFor()
  assert.equal(await p.locator('.gpa-main,.grade-summary,.grade-unavailable,[data-ny-shaded]').count(),0)
  assert(requests.some(u=>u.pathname===base+menu&&!u.search))
  assert(requests.some(u=>u.pathname===base+score&&u.searchParams.get('gnmkdm')==='N42'&&u.searchParams.get('test')==='1'))
  assert(requests.every(u=>u.origin===origin&&(u.pathname===base||u.pathname.startsWith(base+'/'))&&!u.pathname.includes(base+base)),requests.map(u=>u.href))
  assert.deepEqual(errors,[])
  console.log('PASS WebVPN scope, WebVPN login theme, homepage, in-page tabs, weekly and personal schedule, GPA only in grade tab')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
