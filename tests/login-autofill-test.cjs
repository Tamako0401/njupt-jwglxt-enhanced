const fs=require('node:fs')
const assert=require('node:assert/strict')
const {chromium,firefox}=require(process.env.PW_PATH||'playwright')

const script=fs.readFileSync('../dist/njupt-miuix.user.js','utf8')
const school='http://jwglxt.njupt.edu.cn'
const vpn='https://vpn.njupt.edu.cn:8443/http/webvpn35f994eca13c99939dc072124de9e7e8d058298921ede2bb096b0d45fab5cbe1'

// Mirrors the school's jquery.extends, jquery.events and zfsoft V9 login_slogin.html traps:
// hidden body until jQuery ready, three nameless hidden text/password decoys,
// hidden password #hidMm sharing name="mm", text #mm mutating type on focus,
// autocomplete="off", prototype overrides, global Escape cancellation and
// unconditional keydown stopImmediatePropagation() on #yhm/#mm/#yzm.
const headScript=`
(function(){
  Array.prototype.some=function(fn,ctx){for(var i=0;i<this.length;i++)if(fn.call(ctx||window,i,this[i],this))return true;return false};
  Array.prototype.filter=function(fn,ctx){var out=[];for(var i=0;i<this.length;i++)if(fn.call(ctx||window,i,this[i],this))out.push(this[i]);return out};
  Array.prototype.every=function(){return true};
  String.prototype.trim=function(){return String(this).replace(/\\s+/g,'')};
  String.prototype.replaceAll=function(a,b){return String(this).replace(new RegExp(a,'gm'),b)};
  Number.prototype.toFixed=function(){return 'overridden'};

  const readyQueue=[];
  const listeners=new WeakMap();
  function wrap(targets){
    return {
      on(type,selectorOrFn,maybeFn){
        const fn=typeof selectorOrFn==='function'?selectorOrFn:maybeFn;
        const ns=String(type);
        for(const el of targets){
          if(!listeners.has(el))listeners.set(el,[]);
          const wrapped=e=>fn.call(el,e);
          listeners.get(el).push({ns,wrapped,base:ns.split('.')[0]});
          el.addEventListener(ns.split('.')[0],wrapped);
        }
        return this;
      },
      bind(type,fn){return this.on(type,fn)},
      off(type){
        const ns=String(type||'');
        for(const el of targets){
          const list=listeners.get(el)||[];
          const kept=[];
          for(let i=0;i<list.length;i++){
            const item=list[i];
            if(!ns||item.ns===ns||item.base===ns)el.removeEventListener(item.base,item.wrapped);
            else kept.push(item);
          }
          listeners.set(el,kept);
        }
        return this;
      },
      unbind(type){return this.off(type)},
      show(){for(const el of targets)el.style.display='block';return this},
      val(v){
        if(arguments.length===0)return targets[0]?targets[0].value:'';
        for(const el of targets)el.value=v;
        return this;
      },
      focus(){targets[0]?.focus();return this},
      click(fn){
        if(fn)return this.on('click',fn);
        targets[0]?.click();
        return this;
      },
      empty(){for(const el of targets)el.innerHTML='';return this},
      append(html){for(const el of targets)el.insertAdjacentHTML('beforeend',html);return this},
      attr(k,v){
        if(arguments.length===1)return targets[0]?.getAttribute(k);
        for(const el of targets)el.setAttribute(k,v);
        return this;
      },
      removeAttr(k){for(const el of targets)el.removeAttribute(k);return this},
      text(v){
        if(arguments.length===0)return targets[0]?.textContent||'';
        for(const el of targets)el.textContent=v;
        return this;
      }
    };
  }
  function jQuery(arg){
    if(typeof arg==='function'){
      if(document.readyState==='loading')readyQueue.push(arg);
      else arg(jQuery);
      return;
    }
    if(typeof arg==='string')return wrap([...document.querySelectorAll(arg)]);
    if(arg&&arg.nodeType)return wrap([arg]);
    return wrap([]);
  }
  jQuery.founded=v=>v!==undefined&&v!==null&&String(v)!=='';
  jQuery.event={fix:e=>e};
  window.jQuery=window.$=jQuery;
  document.addEventListener('DOMContentLoaded',()=>{while(readyQueue.length)readyQueue.shift()(jQuery)});

  // Mirrors jquery.events.contact-min.js global Escape cancellation.
  jQuery(document).on('keydown.data-api','*',function(e){
    if(e.keyCode===27||e.key==='Escape'){
      e.preventDefault();
      e.stopPropagation();
    }
  });

  // Simulates Bitwarden, KeePassXC-Browser and Firefox LoginManagerChild
  // scanning and filling the form while trailing scripts are still downloading.
  window.scanAndFillLogin=function(username,password){
    const form=document.querySelector('.sl_log_rt form');
    const nonHidden=[...form.querySelectorAll('input:not([type="hidden"]):not([type="submit"]):not([type="button"])')];
    const passwords=[],nonHiddenIds=[],visibleIds=[];
    for(const el of nonHidden){
      if(el.type==='password')passwords.push(el);
      nonHiddenIds.push([el.id,el.type,el.getAttribute('autocomplete')]);
      const r=el.getBoundingClientRect();
      const s=getComputedStyle(el);
      if(r.width>=20&&r.height>=10&&s.display!=='none'&&s.visibility!=='hidden'){
        visibleIds.push(el.id);
      }
    }
    const pairs=[];
    for(const pw of passwords){
      const idx=nonHidden.indexOf(pw);
      let user=null;
      for(let i=idx-1;i>=0;i--){
        if(nonHidden[i].type==='text'||nonHidden[i].type==='email'){user=nonHidden[i];break;}
      }
      pairs.push({user:user?user.id||user.type:'none',pass:pw.id||pw.type});
    }
    for(const pair of pairs){
      const u=document.getElementById(pair.user);
      const p=document.getElementById(pair.pass);
      if(u){u.focus();u.value=username;u.dispatchEvent(new Event('input',{bubbles:true}));}
      if(p){p.focus();p.value=password;p.dispatchEvent(new Event('input',{bubbles:true}));}
    }
    return {
      readyState:document.readyState,
      bodyDisplay:getComputedStyle(document.body).display,
      formAutocomplete:form.getAttribute('autocomplete'),
      nonHiddenIds,
      visibleIds,
      passwordCount:passwords.length,
      pairs,
      hidMmType:document.getElementById('hidMm')?.type,
      mmHasOnfocus:document.getElementById('mm')?.hasAttribute('onfocus'),
      focusTypeMutations:window.focusTypeMutations||0,
      toFixedPreserved:(1.5).toFixed(1)
    };
  };
})();`

const tailLoginScript=`
document.forms[0].action=document.forms[0].action+'?time=1700000000000';
document.forms[0].submit=function(){
  const entries=[];
  for(const el of this.elements){
    if(!el.name||el.disabled)continue;
    entries.push([el.name,el.value,el.id||'',el.type]);
  }
  window.lastSubmitted={action:this.getAttribute('action'),entries};
};
jQuery(function($){
  $('body').show();
  $('#mm,#yzm').empty();
  $('#yhm').focus();
  $('#yhm,#mm,#yzm').unbind('keydown').bind('keydown',function(e){
    if(e.keyCode===13||e.key==='Enter'){
      e.preventDefault();
      $('#dl').click();
    }
    e.stopPropagation();
    e.stopImmediatePropagation();
  });
  $('#dl').click(function(){
    const btn=this;
    $(btn).attr('disabled','disabled').text('登录中...');
    const fail=msg=>{
      $('#tips').empty().append('<span class="glyphicon glyphicon-minus-sign"></span>'+msg).show();
      $(btn).removeAttr('disabled').text('登 录');
      $('#mm').val('');
    };
    if(!$.founded($('#yhm').val()))return fail('用户名不能为空!');
    if(!$.founded($('#mm').val()))return fail('密码不能为空!');
    const yzmDiv=document.getElementById('yzmDiv');
    if(yzmDiv&&yzmDiv.offsetWidth>0&&yzmDiv.offsetHeight>0&&!$.founded($('#yzm').val())){
      return fail('验证码不能为空!');
    }
    const enc='RSA('+$('#mm').val()+')';
    $('#mm').val(enc);
    $('#hidMm').val(enc);
    document.forms[0].submit();
  });
});`

const loginHTML=probeEarly=>`<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>教学管理信息服务平台</title>
  <style>
    *{box-sizing:border-box}
    .container_1170{width:1170px;margin:0 auto}
    .input-group{position:relative;display:table;border-collapse:separate;width:100%}
    .input-group-addon,.input-group .form-control{display:table-cell;vertical-align:middle}
    .input-group-addon{width:1%;white-space:nowrap}
    .input-group .form-control{width:100%}
  </style>
  <script>${headScript}</script>
</head>
<body style="background:#fafafa; display: none;">
  <input type="hidden" name="dlmmsfknt" id="dlmmsfknt" value="1">
  <input type="hidden" name="ydappsfbldlzt" id="ydappsfbldlzt" value="0">
  <input type="hidden" name="mmsfjm" id="mmsfjm" value="1">
  <input type="hidden" name="mmsrddcshkzfs" id="mmsrddcshkzfs" value="0">
  <input type="hidden" name="dlsfbxyzm" id="dlsfbxyzm" value="0">
  <div class="container container_1170">
    <div class="row sl_log_top">
      <div class="col-sm-8 logo_1">
        <img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=">
        <span id="xtmc">南京邮电大学教务管理系统</span>
      </div>
    </div>
    <div class="row sl_log_bor4">
      <div class="col-sm-8 hidden-xs sl_log_lf slideShow">
        <img class="img-responsive" src="/zftal-ui-v5-1.0.2/assets/images/login_bg_pic.jpg">
      </div>
      <div class="col-sm-4 sl_log_rt">
        <form class="form-horizontal" role="form" action="/xtgl/login_slogin.html" method="post" autocomplete="off">
          <input type="hidden" id="csrftoken" name="csrftoken" value="csrf-token-42">
          <input type="hidden" id="language" name="language" value="zh_CN">
          <input type="hidden" name="ydType" id="ydType" value="">
          <div class="tab-content">
            <div id="home" class="tab-pane in active">
              <h5>用户登录</h5>
              <input type="text" style="display: none;" autocomplete="off">
              <input type="password" style="display: none;" autocomplete="off">
              <p style="display: none;" id="tips" class="bg_danger sl_danger"></p>
              <div class="form-group">
                <div class="input-group">
                  <div class="input-group-addon"><img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" width="16" height="16"></div>
                  <input type="text" class="form-control" name="yhm" id="yhm" value="" placeholder="用户名" onblur="" autocomplete="off">
                </div>
              </div>
              <div class="form-group">
                <div class="input-group">
                  <div class="input-group-addon"><img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" width="16" height="16"></div>
                  <input type="password" name="mm" id="hidMm" style="display:none" autocomplete="off">
                  <input type="text" class="form-control" name="mm" id="mm" value="" placeholder="密码" autocomplete="off" onfocus="this.type='password';window.focusTypeMutations=(window.focusTypeMutations||0)+1">
                  <input type="password" style="display:none;" autocomplete="off">
                </div>
              </div>
              <div class="form-group" id="yzmDiv" style="display:none">
                <div class="input-group">
                  <input type="text" class="form-control" name="yzm" id="yzm" placeholder="验证码">
                  <div class="input-group-addon"><img id="yzmPic" width="90" height="34" alt="验证码"></div>
                </div>
              </div>
              <div class="form-group">
                <button type="button" class="btn btn-primary btn-block" id="dl">登 录</button>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  </div>
  ${probeEarly?'<script>setTimeout(function(){window.earlySnapshot=window.scanAndFillLogin("B23010001","S3cret!Pass")},15)</script>':''}
  <script src="/js/globalweb/login/login.js"></script>
</body>
</html>`

async function runSuite(browserType,launchOptions){
  const browser=await browserType.launch({headless:true,...launchOptions})
  try{
    const page=await browser.newPage({viewport:{width:1280,height:800},colorScheme:'dark'})
    page.setDefaultTimeout(4500)
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))

    let probeEarly=true
    await page.route('**/*',async route=>{
      const url=new URL(route.request().url())
      if(url.pathname.endsWith('/login.js')){
        if(probeEarly)await new Promise(r=>setTimeout(r,80))
        return route.fulfill({contentType:'application/javascript; charset=utf-8',body:tailLoginScript})
      }
      if(route.request().resourceType()!=='document')return route.abort()
      return route.fulfill({contentType:'text/html; charset=utf-8',body:loginHTML(probeEarly)})
    })
    await page.addInitScript({content:script})

    for(const target of [
      school+'/xtgl/login_slogin.html;jsessionid=9F01BC23',
      vpn+'/xtgl/login_slogin.html'
    ]){
      await page.goto(target)
      const early=await page.evaluate(()=>window.earlySnapshot)
      assert(early,'early snapshot recorded while trailing login.js was loading')
      assert.equal(early.readyState,'loading')
      assert.equal(early.bodyDisplay,'block')
      assert.equal(early.formAutocomplete,null)
      assert.deepEqual(early.nonHiddenIds,[
        ['yhm','text','username'],
        ['mm','password','current-password'],
        ['yzm','text','off']
      ])
      assert.deepEqual(early.visibleIds,['yhm','mm'])
      assert.equal(early.passwordCount,1)
      assert.deepEqual(early.pairs,[{user:'yhm',pass:'mm'}])
      assert.equal(early.hidMmType,'hidden')
      assert.equal(early.mmHasOnfocus,false)
      assert.equal(early.focusTypeMutations,0)
      assert.equal(early.toFixedPreserved,'overridden')

      // Verify autofilled values survived login.js ready handler and were filled once each.
      assert.equal(await page.locator('#yhm').inputValue(),'B23010001')
      assert.equal(await page.locator('#mm').inputValue(),'S3cret!Pass')
      assert.equal(await page.locator('#hidMm').inputValue(),'')

      // Attach a mock inline password manager menu listener AFTER login.js,
      // mimicking KeePassXC-Browser / Bitwarden inline popup keyboard handling.
      await page.evaluate(()=>{
        window.inlineMenuEvents=[]
        window.inlineMenuOpen=true
        const yhm=document.getElementById('yhm')
        yhm.addEventListener('keydown',e=>{
          window.inlineMenuEvents.push([e.key,e.defaultPrevented])
          if(window.inlineMenuOpen&&e.key==='Enter'){
            e.preventDefault()
            yhm.value='B23019999'
            document.getElementById('mm').value='PickedFromMenu#1'
            window.inlineMenuOpen=false
          }
        })
      })

      await page.locator('#yhm').focus()
      await page.keyboard.press('ArrowDown')
      await page.keyboard.press('Escape')
      await page.keyboard.press('Enter')
      const keyState=await page.evaluate(()=>({
        events:window.inlineMenuEvents,
        submittedYet:!!window.lastSubmitted,
        yhm:document.getElementById('yhm').value,
        mm:document.getElementById('mm').value
      }))
      assert.deepEqual(keyState.events,[
        ['ArrowDown',false],
        ['Escape',false],
        ['Enter',false]
      ])
      assert.equal(keyState.submittedYet,false)
      assert.equal(keyState.yhm,'B23019999')
      assert.equal(keyState.mm,'PickedFromMenu#1')

      // Pressing Enter once the inline menu is closed triggers RSA login submit
      // with the exact original form fields (including both mm parameters).
      await page.locator('#mm').press('Enter')
      const submitted=await page.evaluate(()=>window.lastSubmitted)
      assert(submitted)
      assert.match(submitted.action,/\/xtgl\/login_slogin\.html\?time=1700000000000$/)
      assert.deepEqual(submitted.entries,[
        ['csrftoken','csrf-token-42','csrftoken','hidden'],
        ['language','zh_CN','language','hidden'],
        ['ydType','','ydType','hidden'],
        ['yhm','B23019999','yhm','text'],
        ['mm','RSA(PickedFromMenu#1)','hidMm','hidden'],
        ['mm','RSA(PickedFromMenu#1)','mm','password'],
        ['yzm','','yzm','text']
      ])
    }

    // Also verify late userscript injection (after window.load) repairs the form.
    const latePage=await browser.newPage({viewport:{width:1280,height:800}})
    latePage.on('pageerror',e=>errors.push(e.message))
    probeEarly=false
    await latePage.route('**/*',route=>{
      const url=new URL(route.request().url())
      if(url.pathname.endsWith('/login.js'))return route.fulfill({contentType:'application/javascript; charset=utf-8',body:tailLoginScript})
      if(route.request().resourceType()!=='document')return route.abort()
      return route.fulfill({contentType:'text/html; charset=utf-8',body:loginHTML(false)})
    })
    await latePage.goto(school+'/xtgl/login_slogin.html')
    await latePage.addScriptTag({content:script})
    const late=await latePage.evaluate(()=>window.scanAndFillLogin('B23018888','LatePass!9'))
    assert.deepEqual(late.pairs,[{user:'yhm',pass:'mm'}])
    assert.equal(await latePage.locator('#yhm').inputValue(),'B23018888')
    assert.equal(await latePage.locator('#mm').inputValue(),'LatePass!9')

    assert.deepEqual(errors,[])
  }finally{
    await browser.close()
  }
}

;(async()=>{
  await runSuite(chromium,{
    executablePath:process.env.CHROME_PATH||(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined)
  })
  if(process.env.TEST_FIREFOX==='1'){
    await runSuite(firefox,{executablePath:process.env.FIREFOX_PATH||undefined})
  }
  console.log('PASS login autofill decoy cleanup, early body reveal, single username/password pair, inline menu keys and RSA submit')
})().catch(e=>{console.error(e);process.exitCode=1})
