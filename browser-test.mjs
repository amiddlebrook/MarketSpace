import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true})
try {
 for(const width of [390,768,1440]){
  const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  await page.goto('http://127.0.0.1:8010/')
  await page.waitForSelector('#desk',{timeout:10000})
  const fits=async()=>assert.ok(await page.evaluate(()=>document.body.scrollWidth<=innerWidth+1),'Page overflow at '+width)
  await fits()
  assert.equal(await page.locator('#bars button').count(),8)
  assert.equal(await page.innerText('#daily'),'+9.52%')
  await page.locator('#bars button').nth(2).click()
  assert.equal(await page.innerText('#daily'),'−5.97%')
  await page.click('#replay')
  assert.match(await page.innerText('#reading'),/2025-04-04/)
  await page.check('#previous')
  assert.match(await page.innerText('#comparison'),/Dashed line/)
  await page.uncheck('#bands')
  assert.equal(await page.locator('#label').isVisible(),false)
  await page.locator('#cursor').press('ArrowRight')
  assert.match(await page.innerText('#reading'),/2025-04-07/)
  await page.uncheck('#previous')
  await page.fill('#end','2026-12-18')
  await page.locator('#end').dispatchEvent('change')
  await fits()
  await page.locator('#epochs').getByText('50Y',{exact:true}).click()
  await page.selectOption('#condition','Mars direct')
  assert.match(await page.innerText('#stats'),/11433/)
  await page.click('#tariff')
  assert.equal(await page.locator('#rows tr').count(),8)
  for(let index=0;index<7;index++){
   await page.selectOption('#system',{index})
   await page.locator('#wheel [data-node="1"]').click()
   assert.equal(await page.locator('#wheel [data-node="1"]').getAttribute('aria-pressed'),'true')
  }
  await page.selectOption('#lags',{index:1})
  assert.ok(await page.locator('#lagRows tr').count()>1)
  await page.selectOption('#target',{index:2})
  assert.match(await page.innerText('#forwardTitle'),/Sector 2/)
  console.log("Viewport",width,await page.evaluate(()=>[document.body.scrollWidth,...Array.from(document.querySelectorAll("body *")).filter(el=>el.getBoundingClientRect().right>innerWidth+1&&!el.closest(".scroll,nav")).slice(0,10).map(el=>el.tagName+"#"+el.id+"."+el.className)]))
  assert.ok(await page.evaluate(()=>document.body.scrollWidth<=innerWidth+1))
  assert.deepEqual(errors,[])
  await page.close()
 }
}finally{await browser.close()}
