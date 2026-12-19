const {chromium}=require(process.env.PW_PATH||'playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const src=fs.readFileSync('../dist/njupt-miuix.user.js','utf8')

const pixel='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAAAoCAYAAACrA9ecAAAAOklEQVR42u3PMQEAAAjDMMC/52ECvl60SaeqAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAeDMC3AABW6r+3wAAAABJRU5ErkJggg=='

const loginPage=(extraTop='',extraForm='')=>`<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>教学管理信息服务平台</title>
<style>
.hidden-xs{display:block}
.tab-content>.tab-pane{display:none}
.tab-content>.active{display:block}
.sl_log_bor4{border:4px solid #ededed;background:#f5f5f5}
.sl_log_rt form{background:rgba(255,255,255,.7);padding:15px}
.sl_danger{border:1px solid #f4a2a2;font-size:12px}
</style>
</head>
<body style="background:#fafafa; display: none;">
<input type="hidden" name="dlmmsfknt" id="dlmmsfknt" value="1">
<input type="hidden" name="ydappsfbldlzt" id="ydappsfbldlzt" value="0">
<input type="hidden" name="yzcskz" id="yzcskz" value="3">
<input type="hidden" name="mmsfjm" id="mmsfjm" value="1">
<input type="hidden" name="mmsrddcshkzfs" id="mmsrddcshkzfs" value="0">
<input type="hidden" name="dlsfbxyzm" id="dlsfbxyzm" value="0">
<input type="hidden" name="xxdm" id="xxdm" value="10293">
<div class="container container_1170">
  <div class="row sl_log_top">
    <div class="col-sm-8 logo_1">
      <img src="${pixel}" style="margin-top:-3px">
      <span id="xtmc">南京邮电大学教务管理系统</span>
    </div>
    <div class="col-sm-4 text-right">${extraTop}</div>
  </div>
  <div class="row sl_log_bor4">
    <div class="col-sm-8 hidden-xs sl_log_lf slideShow">
      <img class="img-responsive" src="${pixel}">
    </div>
    <div class="col-sm-4 sl_log_rt">
      <form class="form-horizontal" role="form" action="/xtgl/login_slogin.html" method="post">
        <input type="hidden" id="csrftoken" name="csrftoken" value="token-123">
        <input type="hidden" id="language" name="language" value="zh_CN">
        <div class="tab-content">
          <div id="home" class="tab-pane in active">
            <h5>用户登录</h5>
            <input type="text" style="display: none;" autocomplete="off">
            <input type="password" style="display: none;" autocomplete="off">
            <p style="display: none;" id="tips" class="bg_danger sl_danger"></p>
            <div class="form-group">
              <div class="input-group">
                <div class="input-group-addon"><img src="${pixel}" width="16" height="16"></div>
                <input type="text" class="form-control" name="yhm" id="yhm" value="" placeholder="用户名" autocomplete="off">
              </div>
            </div>
            <div class="form-group">
              <div class="input-group">
                <div class="input-group-addon"><img src="${pixel}" width="16" height="16"></div>
                <input type="password" name="mm" id="hidMm" style="display:none" autocomplete="off">
                <input type="text" class="form-control" name="mm" id="mm" value="" placeholder="密码" autocomplete="off" onfocus="this.type='password'">
                <input type="password" style="display:none;" autocomplete="off">
              </div>
            </div>
            <div class="form-group" id="yzmDiv" style="display:none">
              <div class="input-group">
                <input type="text" class="form-control" name="yzm" id="yzm" placeholder="验证码" autocomplete="off">
                <div class="input-group-addon"><img id="yzmPic" src="${pixel}" alt="验证码" onclick="window.refreshed=(window.refreshed||0)+1"></div>
              </div>
            </div>
            <div class="form-group">
              <button type="button" class="btn btn-primary btn-block" id="dl">登 录</button>
            </div>
            ${extraForm}
          </div>
          <div id="profile" class="tab-pane" align="center">
            <img id="qrcode" src="${pixel}" class="img-thumbnail" style="weight:220px;height:220px;">
            <p class="tipsqrcode">微信扫码</p>
          </div>
          <div class="qcode" id="qcodepc" style="display:none;">
            <p>统一身份认证</p>
            <div id="qrcode1"><div id="qrcode-img"><img alt="Scan me!" src="${pixel}"></div></div>
            <span>打开教务app<br>在【首页】页面上打开扫一扫</span>
          </div>
        </div>
      </form>
    </div>
  </div>
</div>
<div id="footerID" class="footer">
  <p>版权所有© Copyright 1999-2026 正方软件股份有限公司　　版本V-9.0</p>
</div>
<script>
window.originalForm=document.forms[0];
window.originalYhm=document.getElementById('yhm');
window.originalMm=document.getElementById('mm');
document.forms[0].action=document.forms[0].action+'?time=1700000000000';
document.forms[0].submit=function(){
  window.submitted={
    sameForm:this===window.originalForm,
    formsCount:document.forms.length,
    action:this.getAttribute('action'),
    csrf:document.getElementById('csrftoken').value,
    yhm:document.getElementById('yhm').value,
    mm:document.getElementById('mm').value,
    hidMm:document.getElementById('hidMm').value,
    yzm:document.getElementById('yzm').value
  };
};
['yhm','mm','yzm'].forEach(function(id){
  var el=document.getElementById(id);
  el.addEventListener('keydown',function(e){
    if(e.key==='Enter'){e.preventDefault();document.getElementById('dl').click();}
  });
});
document.getElementById('dl').addEventListener('click',function(){
  var btn=this,tips=document.getElementById('tips');
  var yhm=document.getElementById('yhm'),mm=document.getElementById('mm');
  var yzmDiv=document.getElementById('yzmDiv'),yzm=document.getElementById('yzm');
  btn.setAttribute('disabled','disabled');
  btn.textContent='登录中...';
  var fail=function(msg){
    tips.innerHTML='<span class="glyphicon glyphicon-minus-sign"></span>'+msg;
    tips.style.display='block';
    btn.removeAttribute('disabled');
    btn.textContent='登录';
    mm.value='';
  };
  if(!yhm.value.trim())return fail('用户名不能为空!');
  if(!mm.value.trim())return fail('密码不能为空!');
  var yzmVisible=yzmDiv.offsetWidth>0&&yzmDiv.offsetHeight>0;
  if(yzmVisible&&!yzm.value.trim())return fail('验证码不能为空!');
  var enc='RSA('+mm.value+')';
  mm.value=enc;
  document.getElementById('hidMm').value=enc;
  if(window.holdLoading)return;
  document.forms[0].submit();
});
</script>
</body>
</html>`

;(async()=>{
 const browser=await chromium.launch({
   executablePath:process.env.CHROME_PATH||(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
   headless:true
 })
 try{
  const p=await browser.newPage({viewport:{width:1280,height:840}})
  p.setDefaultTimeout(3500)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))

  let currentHTML=loginPage()
  await p.route('**/*',r=>{
    const url=new URL(r.request().url())
    if(url.pathname==='/xtgl/login_logout.html'){
      return r.fulfill({contentType:'text/html; charset=utf-8',body:'<!doctype html><html><body>已退出</body></html>'})
    }
    return r.fulfill({contentType:'text/html; charset=utf-8',body:currentHTML})
  })
  await p.addInitScript({content:src})

  // Logout endpoint must remain excluded.
  await p.goto('http://jwglxt.njupt.edu.cn/xtgl/login_logout.html')
  assert.equal(await p.locator('#njupt-miuix').count(),0)

  // Standard NJUPT login_slogin.html page.
  await p.goto('http://jwglxt.njupt.edu.cn/xtgl/login_slogin.html')
  const brand=p.locator('#njupt-miuix .ny-login-brand')
  await brand.waitFor()
  assert.equal(await p.locator('html').getAttribute('data-nymx'),'on')
  assert.equal(await p.locator('html').getAttribute('data-nylogin'),'')
  assert.equal(await p.locator('dialog').count(),0)
  assert.equal(await brand.locator('h1').innerText(),'南京邮电大学教务管理系统')
  assert.equal(await brand.locator('.conn-badge').innerText(),'校内教务直连')
  assert(!await p.locator('.sl_log_lf').isVisible())
  assert(!await p.locator('.sl_log_top .logo_1').isVisible())
  assert(!await p.locator('#tips').isVisible())
  assert(!await p.locator('#profile').isVisible())
  assert(!await p.locator('#qcodepc').isVisible())

  // Original DOM form and inputs are projected via Shadow DOM slots, never cloned.
  const domIntegrity=await p.evaluate(()=>({
    hasSlots:!!document.body.shadowRoot?.querySelector('slot[name=brand]')&&
      !!document.body.shadowRoot?.querySelector('slot[name=footer]')&&
      !!document.body.shadowRoot?.querySelector('slot[name=overlays]'),
    formsCount:document.forms.length,
    sameForm:document.forms[0]===window.originalForm,
    sameYhm:document.getElementById('yhm')===window.originalYhm,
    sameMm:document.getElementById('mm')===window.originalMm
  }))
  assert.deepEqual(domIntegrity,{hasSlots:true,formsCount:1,sameForm:true,sameYhm:true,sameMm:true})

  // Verify Miuix desktop two-column layout and visual tokens.
  const brandBox=await brand.boundingBox()
  const formBox=await p.locator('.sl_log_rt').boundingBox()
  assert(brandBox.x+brandBox.width<=formBox.x+4&&Math.abs((brandBox.y+brandBox.height/2)-(formBox.y+formBox.height/2))<30)
  const styles=await p.evaluate(()=>{
    const card=getComputedStyle(document.body.shadowRoot.querySelector('.ny-login-card'))
    const field=getComputedStyle(document.querySelector('#yhm').closest('.input-group'))
    const oldIcon=getComputedStyle(document.querySelector('#yhm').closest('.input-group').querySelector('.input-group-addon img'))
    const dl=getComputedStyle(document.getElementById('dl'))
    return {cardRadius:card.borderRadius,fieldRadius:field.borderRadius,oldIconDisplay:oldIcon.display,dlRadius:dl.borderRadius,dlBg:dl.backgroundColor}
  })
  assert.equal(styles.cardRadius,'32px')
  assert.equal(styles.fieldRadius,'16px')
  assert.equal(styles.oldIconDisplay,'none')
  assert.equal(styles.dlRadius,'16px')
  assert.equal(styles.dlBg,'rgb(52, 130, 255)')
  await p.screenshot({path:'login-desktop.png',animations:'disabled'})

  // Validation error styling (#tips) and captcha visibility (#yzmDiv:visible).
  await p.locator('#dl').click()
  await p.locator('#tips').waitFor({state:'visible'})
  assert.match(await p.locator('#tips').innerText(),/用户名不能为空/)
  assert(!await p.locator('#tips .glyphicon').isVisible())
  assert.equal(await p.locator('#tips').evaluate(el=>getComputedStyle(el).borderRadius),'16px')

  await p.evaluate(()=>{document.getElementById('yzmDiv').style.display='block'})
  assert(await p.locator('#yzmPic').isVisible())
  await p.locator('#yzmPic').click()
  assert.equal(await p.evaluate(()=>window.refreshed),1)
  await p.locator('#yhm').fill('B23010001')
  await p.locator('#mm').click()
  assert.equal(await p.locator('#mm').getAttribute('type'),'password')
  await p.locator('#mm').fill('Secr3t!Pass')
  await p.locator('#dl').click()
  assert.match(await p.locator('#tips').innerText(),/验证码不能为空/)
  await p.screenshot({path:'login-captcha-error.png',animations:'disabled'})

  // Disabled state during login & Enter key submission with RSA encryption intact.
  await p.locator('#mm').fill('Secr3t!Pass')
  await p.locator('#yzm').fill('7k9m')
  await p.evaluate(()=>{window.holdLoading=true})
  await p.locator('#yzm').press('Enter')
  assert.equal(await p.locator('#dl').isDisabled(),true)
  assert.equal(await p.locator('#dl').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(194, 217, 255)')
  await p.evaluate(()=>{
    window.holdLoading=false
    document.getElementById('dl').removeAttribute('disabled')
    document.getElementById('mm').value='Secr3t!Pass'
  })
  await p.locator('#yzm').press('Enter')
  const submitted=await p.evaluate(()=>window.submitted)
  assert.deepEqual(submitted,{
    sameForm:true,
    formsCount:1,
    action:'http://jwglxt.njupt.edu.cn/xtgl/login_slogin.html?time=1700000000000',
    csrf:'token-123',
    yhm:'B23010001',
    mm:'RSA(Secr3t!Pass)',
    hidMm:'RSA(Secr3t!Pass)',
    yzm:'7k9m'
  })

  // Dynamic school title (#xtmc language switch) and dialog overlay slot projection.
  currentHTML=loginPage(
    '<button type="button" class="btn btn-default btn-lang btn-lang-enabled" value="zh_CN">中文</button><button type="button" class="btn btn-default btn-lang" id="lang-en" value="en_US">English</button>',
    '<div class="form-group"><button type="button" class="btn btn-block" id="tysfyzdl" style="background-color:#blue">统一身份认证登录</button></div>'
  )
  await p.goto('http://jwglxt.njupt.edu.cn/')
  await brand.waitFor()
  assert(await p.locator('#lang-en').isVisible())
  assert(await p.locator('#tysfyzdl').isVisible())
  assert.notEqual(await p.locator('#tysfyzdl').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(0, 0, 255)')
  await p.evaluate(()=>{document.getElementById('xtmc').textContent='Teaching integrated information service platform'})
  await brand.locator('h1',{hasText:'Teaching integrated information service platform'}).waitFor()

  await p.evaluate(()=>{
    document.body.insertAdjacentHTML('beforeend','<div class="modal in" style="display:block" role="dialog"><div class="modal-dialog"><div class="modal-content"><div class="modal-header"><button class="close" onclick="this.closest(\'.modal\').remove()">×</button><h4 class="modal-title">用户协议</h4></div><div class="modal-body">请阅读协议条款</div></div></div></div>')
  })
  await p.locator('.modal[data-ny-dialog]').waitFor()
  assert.equal(await p.locator('.modal').getAttribute('slot'),'overlays')
  await p.keyboard.press('Escape')
  assert.equal(await p.locator('.modal').count(),0)

  // Dark mode and mobile responsive layout.
  await p.emulateMedia({colorScheme:'dark'})
  await p.locator('#njupt-miuix .ny-login-brand.m-theme-dark').waitFor()
  assert.equal(await p.evaluate(()=>getComputedStyle(document.body).color),'rgb(244, 246, 251)')
  await p.screenshot({path:'login-dark.png',animations:'disabled'})

  await p.setViewportSize({width:390,height:844})
  const mBrand=await brand.boundingBox()
  const mForm=await p.locator('.sl_log_rt').boundingBox()
  const mBtn=await p.locator('#dl').boundingBox()
  assert(mBrand.y+mBrand.height<=mForm.y+12)
  assert(mBtn.y+mBtn.height<844)
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await p.screenshot({path:'login-mobile.png',animations:'disabled'})

  assert.deepEqual(errors,[])
  console.log('PASS login Miuix card, slot projection, validation, captcha visibility, RSA submit, dark mode and mobile layout')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
