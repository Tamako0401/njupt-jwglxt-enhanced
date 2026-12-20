const fs=require('node:fs'),assert=require('node:assert/strict')
const {chromium}=require(process.env.PW_PATH||'playwright')
const {page,course}=require('./results-fixture.cjs')
const source=fs.readFileSync('../dist/njupt-miuix.user.js','utf8')
;(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH || (require('node:fs').existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)})
 try{
  const p=await b.newPage({viewport:{width:1520,height:920}})
  p.setDefaultTimeout(4200)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  const menu='<html><head><meta charset="utf-8"></head><body><ul class="navbar-nav"><li><a onclick="clickMenu(\'N0042\',\'/cjcx/cjcx_cxDgXscj.html\',\'学生成绩查询\')">学生成绩查询</a></li></ul></body></html>'
  const requests=[]
  await p.route('**/*',r=>{
    const path=new URL(r.request().url()).pathname
    requests.push(path)
    const body=path.includes('/kcyx/')?course().replace('自主选课','教学管理信息服务平台'):
      path==='/preselection'?course().replace('自主选课','课程预选'):path.includes('index_initMenu')?menu:path.includes('roster')?page(true):path.includes('courses')?course():page(false)
    return r.fulfill({contentType:'text/html; charset=utf-8',body})
  })
  const load=async page=>{
   await p.goto('http://jwglxt.njupt.edu.cn/'+page)
   await p.addScriptTag({content:source})
   const notice=p.locator('.usage-notice')
   if(await notice.count())await notice.getByRole('button',{name:'我已知晓'}).click()
  }
  await p.emulateMedia({colorScheme:'dark'})
  await load('grades')
  const gpa=p.locator('.gpa-main strong')
  await p.locator('.grade-row').nth(8).waitFor()
  const expected=((2*4.5+3*3.5+3+5+4*3.5)/16).toFixed(2)
  assert.equal(await gpa.innerText(),expected)
  assert.deepEqual(await p.evaluate(()=>[xnm.selectedIndex,xqm.selectedIndex,tabGrid.p.rowNum,window.requests]),[0,0,100,1])
  assert(!await p.locator('.ui-pg-selbox').isVisible())
  assert(!await p.locator('.ui-jqgrid-pager').isVisible())
  const gradient=await p.locator('.grade-row').evaluateAll(rows=>rows.map(n=>[n.style.getPropertyValue('--ny-fill'),n.matches('.failed'),n.offsetHeight]))
  assert.deepEqual(gradient.slice(0,5).map(x=>x.slice(0,2)),[['87.5%',false],['62.5%',false],['0%',false],['100%',true],['100%',false]])
  assert(gradient.every(x=>x[2]>=58))
  const darkRow=await p.locator('.grade-row').first().evaluate(n=>getComputedStyle(n).backgroundImage)
  assert.match(darkRow,/rgb\(33, 57, 92\).*rgb\(34, 36, 42\)/)
  assert.equal(await p.locator('body').evaluate(n=>getComputedStyle(n).backgroundColor),'rgb(18, 19, 22)')
  await p.screenshot({path:'grade-list-dark.png',animations:'disabled'})
  await p.emulateMedia({colorScheme:'light'})
  assert.match(await p.locator('.grade-row').first().evaluate(n=>getComputedStyle(n).backgroundImage),/rgb\(255, 255, 255\)/)
  await p.screenshot({path:'grade-list.png'})
  await p.locator('.grade-row').nth(1).getByText('查看').click()
  assert.equal(await p.evaluate(()=>window.did),1)
  await p.locator('.grade-row').nth(1).getByText('更多').click()
  assert.match(await p.locator('.grade-details').innerText(),/CS001/)
  await p.getByRole('button',{name:'卡片',exact:true}).click()
  await p.locator('.record').nth(8).waitFor()
  assert.equal(await p.locator('.rowtitle strong.failed').count(),2)
  await p.mouse.move(2,2)
  await p.waitForTimeout(200)
  await p.screenshot({path:'grade-cards.png',fullPage:true})
  for(const width of [320,390,583,1040]){
    await p.setViewportSize({width,height:900})
    const valid=await p.locator('.rowtitle strong').evaluateAll(ns=>ns.every(n=>{
      const b=n.getBoundingClientRect(),a=n.previousElementSibling.getBoundingClientRect()
      return b.right<=innerWidth+1&&(b.x>=a.right-1||b.top>=a.bottom-1)&&n.offsetHeight<48&&n.scrollWidth<=n.clientWidth+1
    }))
    assert(valid)
    if(width===390)await p.screenshot({path:'grade-phone.png'})
  }
  await p.setViewportSize({width:1520,height:920})
  await p.evaluate(()=>{xnm.selectedIndex=1;search_go.click()})
  await p.waitForFunction(()=>document.querySelectorAll('tr.jqgrow').length===2)
  await p.waitForTimeout(300)
  assert.equal(await p.locator('.record').count(),2)
  assert.equal(await gpa.innerText(),'3.90')
  assert.match(await p.locator('.tools').innerText(),new RegExp('全部学期平均学分绩点 '+expected))
  assert.equal(await p.evaluate(()=>window.requests),2)
  const checkNoGpa=async()=>{
    assert.equal(await p.locator('.grade-summary,.gpa-main,.grade-unavailable,.grade-switch,.grade-row,[data-ny-shaded],iframe[name=ny-gpa-source]').count(),0)
    assert(!requests.some(path=>path.includes('index_initMenu')||path.includes('/cjcx/')),requests.join(', '))
  }
  requests.length=0
  await load('roster')
  await p.locator('tr.jqgrow').nth(8).waitFor()
  await p.waitForTimeout(380)
  assert.equal(await p.locator('.grade-switch').count(),0)
  assert.equal(await p.locator('tr[data-ny-shaded]').count(),0)
  assert.equal(await gpa.count(),0)
  await checkNoGpa()
  assert.equal(await p.locator('tr.jqgrow').count(),9)
  for(const url of ['preselection','kcyx/kcyx_cxYxkcIndex.html']){
    requests.length=0
    await load(url)
    await p.locator('[data-ny-catalog-row]').nth(9).waitFor()
    await checkNoGpa()
    assert.equal(await p.evaluate(()=>window.enroll),0)
  }
  console.log('PASS preselection by title and route, no GPA or grade requests')
  requests.length=0
  await load('courses')
  await p.locator('[data-ny-catalog-row]').nth(9).waitFor()
  await p.waitForTimeout(260)
  assert.deepEqual(await p.evaluate(()=>[window.batches,window.enroll]),[2,0])
  await checkNoGpa()
  const courseNames=p.locator('.kcmc>a')
  const positions=await courseNames.evaluateAll(nodes=>nodes.map(n=>Math.round(n.getBoundingClientRect().left)))
  assert.equal(new Set(positions).size,1)
  await p.screenshot({path:'course-catalog.png'})
  await courseNames.nth(2).click()
  assert.equal(await p.evaluate(()=>window.detail),2)
  await p.mouse.move(0,0)
  for(const width of [320,390,583,1024]){
    await p.setViewportSize({width,height:900})
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1))
    if(width===390)await p.screenshot({path:'catalog-phone.png'})
  }
  await checkNoGpa()
  assert.deepEqual(errors,[])
  console.log('PASS all terms and pages, weighted GPA, grade bars and failed results, native links, mobile cards, filtered rows, plain roster without GPA, course loading and prerequisite alignment')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
