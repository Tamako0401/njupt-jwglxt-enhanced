const {chromium}=require(process.env.PW_PATH||'playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const src=fs.readFileSync('../dist/njupt-miuix.user.js','utf8')
const groups={'信息查询':['个人课表查询','选课名单查询','学生成绩查询'],'选课选教材':['课程预选','自主选课']}
const all=Object.values(groups).flat()
const nav='<div class="navbar navbar-default"><div class="navbar-header"><a class="navbar-brand" href="#">南京邮电大学教务管理系统</a></div></div><nav class="navbar"><ul class="nav navbar-nav">'+Object.entries(groups).map(([k,items])=>'<li class="dropdown"><a class="dropdown-toggle">'+k+'</a><ul class="dropdown-menu">'+items.map(t=>'<li><a href="#">'+t+'</a></li>').join('')+'</ul></li>').join('')+'</ul></nav>'
const apps='<div class="index_wdyy"><h3><span>我的应用</span><a href="#" class="sz" id="wdyy_szbtn"></a></h3><ul class="list-unstyled" id="index_wdyy"><li><a href="#" title="课程表">课程表</a></li></ul></div>'
// Overview of the overrides in the school's jquery.extends.contact-min.js and jquery.zftal.contact-min.js.
const hijack=`(function(){
  var extendArr={
    every:function(d,e){var c=e||window;for(var b=0,a=this.length;b<a;++b){}return true},
    some:function(d,e){var c=e||window;for(var b=0,a=this.length;b<a;++b){if(d.call(c,b,this[b],this)){return true}}return false},
    filter:function(f,g){var e=g||window;var b=[];for(var d=0,c=this.length;d<c;++d){if(!f.call(e,d,this[d],this)){continue}b.push(this[d])}return b},
    lastIndexOf:function(){return -2}
  };
  for(var method in extendArr){Array.prototype[method]=extendArr[method]}
  Array.prototype.indexOf=function(b,c){for(var a=0;a<this.length;++a){if(this[a]===b){return a}}return -1};
  String.prototype.trim=function(){return String(this).replace(/\\s+/ig,'')};
  String.prototype.replaceAll=function(d,c){return String(this).replace(new RegExp(d,'gm'),c)};
  Number.prototype.toFixed=function(){return 'overridden'};
})();`
const sample='<!doctype html><html lang="zh"><meta charset="utf-8"><style>body{margin:0;font:16px system-ui}nav ul{display:flex;gap:12px;list-style:none}.dropdown-menu{display:none}</style><body class="body-container">'+nav+apps+'<script>'+hijack+'</script></body></html>'
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH || (require('node:fs').existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),headless:true})
 try{
  const p=await browser.newPage({viewport:{width:1280,height:940},colorScheme:'dark'})
  p.setDefaultTimeout(2600)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:sample}))
  await p.addInitScript({content:'window.GM_getValue=(k,d)=>k==="njupt:usageNotice:1"?true:d;window.GM_setValue=()=>{};\n'+src})
  await p.goto('https://fixture.invalid/xtgl/login_slogin.html')
  assert.equal(await p.evaluate(()=>(1.5).toFixed(1)),'overridden')
  assert.equal(await p.locator('#njupt-miuix').count(),0)
  await p.goto('https://fixture.invalid/xtgl/index_initMenu.html')
  const links=p.locator('#njupt-miuix .link')
  await links.first().waitFor()
  assert.equal(await links.first().evaluate(n=>getComputedStyle(n).colorScheme),'dark')
  const titles=await links.allTextContents()
  for(const t of all)assert(titles.some(x=>x.startsWith(t)),t)
  assert(titles.some(x=>x.startsWith('课程表')))
  const health=await p.evaluate(()=>({
    some:[10,20].some((v,i)=>v===10&&i===0),
    filter:[5,6].filter((v,i)=>v===5&&i===0).join(),
    every:[7,8].every((v,i)=>i<1),
    indexOf:[1,2,1].indexOf(1,1),
    lastIndexOf:[3,4,3].lastIndexOf(3),
    trim:' a b '.trim(),
    replaceAll:'a.b.c'.replaceAll('.',''),
    toFixed:(1.5).toFixed(1)
  }))
  assert.deepEqual(health,{some:true,filter:'5',every:false,indexOf:2,lastIndexOf:2,trim:'a b',replaceAll:'abc',toFixed:'1.5'})
  await p.waitForTimeout(1000)
  assert.equal(await p.locator('.menu-gap').count(),0)
  await p.evaluate(()=>document.querySelector('.dropdown-menu').insertAdjacentHTML('beforeend','<li><span role="link" data-route="unknown">新业务入口</span></li>'))
  await p.getByRole('dialog',{name:'脚本可能已过时'}).waitFor()
  assert.match(await p.locator('.menu-gap').innerText(),/新业务入口/)
  assert.deepEqual(errors,[])
  console.log('PASS prototype overrides restored, app settings button ignored, menu gap alert')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
