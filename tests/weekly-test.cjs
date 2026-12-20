const {chromium}=require(process.env.PW_PATH||'playwright')
const assert=require('node:assert/strict'),fs=require('node:fs')
const src=fs.readFileSync('../dist/njupt-miuix.user.js','utf8')
const domain='http://jwglxt.njupt.edu.cn'
const head=t=>'<!doctype html><html lang="zh"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+t+'</title><style>body{font:15px system-ui;margin:0}*{box-sizing:border-box}form{display:flex;align-items:center;gap:12px;flex-wrap:wrap}</style></head><body>'
const weekPath='/kbcx/xskbcxZccx_cxXskbcxIndex.html'
const link=(title,path)=>'<li><a href="'+path+'">'+title+'</a></li>'
const home=head('教学管理信息服务平台')+'<ul class="navbar-right"><li>同学</li></ul><div class="index_grxx"><div id="yhxxIndex"><div class="media-body"><h4>示例同学 学生</h4><p></p></div></div></div><nav><ul class="navbar-nav"><li><a class="dropdown-toggle">信息查询</a><ul class="dropdown-menu">'+link('学生课表查询（按周次）',weekPath)+link('学生成绩查询','/cjcx/cjcx_cxDgXscj.html')+link('个人课表查询','/calendar')+link('查询空闲教室','/empty')+link('考试信息查询','/exam')+link('教师课表查询','/lecturer')+'<li><span data-route="xx" role="link">测试新入口</span></li></ul></li></ul></nav></body></html>'
const rows='<tr><th>节次</th>'+[...'一二三四五六日'].map(x=>'<th>周'+x+'</th>').join('')+'</tr>'+Array.from({length:12},(_,i)=>'<tr><td>'+(i+1)+'</td>'+[1,2,3,4,5,6,7].map(j=>'<td id="td_'+j+'-'+(i+1)+'"></td>').join('')+'</tr>').join('')
const weekly=head('学生课表查询（按周次）')+'<div id="fzymnrxx"><form class="form-horizontal">学年<select id="xnm"><option value="2026">2026-2027</option></select>学期<select id="xqm"><option value="3">1</option><option value="12" selected>2</option></select><label><input type="radio" name="radio1" value="1" checked>周次课表</label><button type="button" id="to-search" class="btn-primary">查询</button></form><div id="dx-block"><form id="zcview"><div id="zsli">周次　<select id="zs"><option value="1">1(2027-02-22至2027-02-28)</option></select></div></form></div><div class="sccon"><div class="kbsec"><table class="weui-table" id="myTab" style="display:none">'+rows+'</table></div><div class="fixtop">旧表头</div></div></div><script>'+
 'xqm.onchange=()=>{zs.innerHTML="<option value=1>1(2026-08-31至2026-09-06)</option><option value=15>15(2026-12-07至2026-12-13)</option><option value=16>16(2026-12-14至2026-12-20)</option>"};'+
 'function lesson(day,n,title,teacher,room){document.getElementById("td_"+day+"-"+n).innerHTML="<div class=lesson data-kcmc="+title+" data-cdmc="+room+" data-jsxm="+teacher+" data-jcor="+n+"-"+(n+1)+" data-xqj="+day+" data-zcd=1-18周><table><tr><td><p class=weui-grid__label>"+title+"</p></td></tr></table></div>"}'+
 'document.getElementById("to-search").onclick=()=>{myTab.style.display="table";if(zs.value==="16"){lesson(1,1,"通信原理","黄老师","教三201");lesson(4,3,"计算机网络","林老师","教二305");lesson(5,1,"智能感知","江老师","教四201")}else lesson(2,3,"其他周的课程","老师","教一101")}</script></body></html>'
const grades=head('学生成绩查询')+'<table class="table"><thead><tr><th>学年</th><th>学期</th><th>课程代码</th><th>课程名称</th><th>学分</th><th>成绩</th><th>绩点</th><th>课程归属</th></tr></thead><tbody>'+
 [['2025','1','A1','工程训练',3,85,3.5,'必修'],['2025','1','A2','文艺鉴赏',2,95,'0.0','全校任选课'],['2025','1','A3','体育竞技',1,80,3,'全校任选课'],['2025','1','A4','实践课',1,59,0,'必修']].map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table></body></html>'
const teacher=head('教师课表查询')+'<div id="searchBot"><div class="extra"><div><i id="xszdConfig">⚙</i></div><div><label class="checkbox-inline"><input type="checkbox" id="zxszjjs">只显示主讲教师</label></div></div></div><div id="dyModal" class="modal" role="dialog"><div class="modal-dialog"><div class="modal-content"><div class="modal-header"><button class="close" data-dismiss="modal">×</button><h4>自定义查询</h4></div><div class="modal-body"><div class="bootbox-body"><div class="row dy-box">'+
 ['未配置','已配置'].map((title,i)=>'<div class="col-md-6 '+(i?'ypz':'wpz')+'"><div class="tab_box"><div class="tit-box"><span class="title">'+title+'</span></div><div class="demo_college"><ul id="'+(i?'selectUl':'unselectUl')+'">'+(i?['学年','学期','校区','部门','职称','教师','是否外聘','开课学院','导入教师'].map(v=>'<li class="width-24"><label class="college_li"><span>'+v+'</span></label></li>').join(''):'')+'</ul></div></div></div>').join('')+'</div></div></div><div class="modal-footer"><button class="btn-primary">确定</button><button>关闭</button></div></div></div></div></body></html>'
;(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH || (require('node:fs').existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)})
 try{
 const p=await browser.newPage({viewport:{width:1460,height:890}})
 p.setDefaultTimeout(4600)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.clock.setFixedTime(new Date('2026-12-18T08:30:00Z'))
 await p.route('**/*',r=>{
   const path=new URL(r.request().url()).pathname
   const body=path.includes('index_initMenu')?home:path===weekPath?weekly:path==='/teacher'?teacher:grades
   r.fulfill({contentType:'text/html; charset=utf-8',body})
 })
 const open=async path=>{
   await p.goto(domain+path)
   await p.addScriptTag({content:src})
 }
 const snap=async name=>{await p.mouse.move(1,1);await p.waitForTimeout(260);await p.screenshot({path:name+'.png',animations:'disabled'})}
 await open('/xtgl/index_initMenu.html')
 await p.waitForTimeout(1200)
 assert.equal(await p.locator('.usage-notice[open]').count(),1)
 assert.equal(await p.locator('dialog[open]').count(),1)
 await snap('usage-notice')
 await p.getByText('我已知晓').click()
 await p.locator('.menu-gap[open]').waitFor()
 assert.equal(await p.locator('dialog[open]').count(),1)
 await p.getByText('知道了').click()
 await p.getByText('第 16 教学周',{exact:true}).waitFor()
 assert.equal(await p.locator('.week-course').count(),3)
 assert.equal(await p.locator('.week-course .when small').count(),3)
 assert((await p.locator('.week-course .when small').allInnerTexts()).every(value=>!value.includes('*')))
 await p.locator('.profile-button').click()
 await p.evaluate(()=>document.querySelector('.media-body p').textContent='示例学院 T000002')
 await p.locator('.account-pop').getByText('T000002').waitFor()
 assert.match(await p.locator('.account-pop').innerText(),/示例学院/)
 await p.locator('.profile-button').click()
 await snap('dated-home')
 await p.emulateMedia({colorScheme:'dark'})
 await snap('dated-home-dark')
 assert.equal(await p.locator('.weekly .m-card').first().evaluate(n=>getComputedStyle(n).backgroundColor),'rgb(34, 36, 42)')
 const searchColor=await p.locator('.m-search-bar__input').first().evaluate(n=>getComputedStyle(n).color)
 assert(searchColor.match(/\d+/g).slice(0,3).every(channel=>Number(channel)>180),searchColor)
 await p.emulateMedia({colorScheme:'light'})
 await open(weekPath)
 assert.equal(await p.locator('.usage-notice').count(),0)
 await p.evaluate(()=>{xqm.selectedIndex=0;xqm.dispatchEvent(new Event('change'));zs.value='16';document.getElementById('to-search').click()})
 await p.locator('.course').first().waitFor()
 assert.equal(await p.locator('.course').count(),3)
 assert.equal(await p.locator('.weekday small').count(),7)
 assert(await p.locator('.sccon').isHidden())
 await snap('dated-grid')
 await open('/cjcx/cjcx_cxDgXscj.html')
 assert.equal(await p.locator('.gpa-main strong').innerText(),'2.63')
 assert.equal(await p.locator('.grade-row').nth(1).evaluate(n=>n.style.getPropertyValue('--ny-fill')),'100%')
 assert.match(await p.locator('.grade-row').nth(1).innerText(),/0\.0/)
 assert.match(await p.locator('.grade-info').innerText(),/全校任选课 2 门/)
 await snap('excluded-electives')
 await open('/teacher')
 await p.locator('[data-ny-custom-query]').waitFor()
 assert.equal(await p.locator('[data-ny-notice]').count(),0)
 assert(await p.locator('#dyModal .modal-header').evaluate(header=>{
   const bounds=header.getBoundingClientRect()
   return !!document.elementFromPoint(bounds.left+24,bounds.top+24)?.closest('#dyModal')
 }),'The navigation rail must stay behind the query dialog')
 await snap('teacher-query')
 await p.evaluate(()=>localStorage.removeItem('njupt:usageNotice:1'))
 await open('/teacher')
 assert.equal(await p.locator('.usage-notice[open]').count(),1)
 await p.reload()
 await p.addScriptTag({content:src})
 assert.equal(await p.locator('.usage-notice').count(),0)
 assert.deepEqual(errors,[])
 console.log('PASS disclaimer queue, dated week from second term default, late account, weekly view, elective exclusion, custom query')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
