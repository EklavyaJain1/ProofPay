import {chromium,expect} from '@playwright/test';
import {createServer} from 'vite';
import fs from 'node:fs';
process.env.PROOFPAY_DB=':memory:';
const server=await createServer({server:{host:'127.0.0.1',port:5174,strictPort:true}});await server.listen();
fs.mkdirSync('tmp/screenshots',{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:1100}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
try{
await page.goto('http://127.0.0.1:5174',{waitUntil:'networkidle'});
await page.locator('#review').waitFor();
await page.click('#review');await expect(page.locator('#task-error')).toContainText('Connect the local wallet');
await page.click('#wallet');await expect(page.locator('#wallet')).toContainText('connected');
await page.fill('#invoice','description,quantity,unitPrice\nBlue pens,3,2.50\nNotebook,2,4.00');
await page.click('[data-provider="quickscan"]');await page.click('#review');await expect(page.locator('#task-error')).toContainText('expired or revoked');
await page.click('[data-provider="auto"]');await page.fill('#budget','0.50');await page.click('#review');await expect(page.locator('#task-error')).toContainText('task budget');
await page.fill('#budget','2');await page.click('#review');await page.click('#decline');await expect(page.locator('#dialog')).not.toBeVisible();
await page.click('#review');await page.click('#approve');await expect(page.locator('#dialog')).toContainText('$15.50');await expect(page.locator('#dialog')).toContainText('Blue pens');
await page.click('[data-verify]');await expect(page.locator('[data-verify]')).toContainText('verified');
await page.screenshot({path:'tmp/screenshots/receipt.png'});
await page.click('[data-close]');await page.reload({waitUntil:'networkidle'});await page.click('[data-view="transactions"]');await expect(page.locator('tbody tr')).toHaveCount(1);
await page.click('[data-view="controls"]');await page.click('#chain-run');await expect(page.locator('#chain-result')).toContainText('Seller confirmed payment',{timeout:60000});await page.fill('#limit','10');await page.click('button[type="submit"]');await expect(page.locator('#toast')).toContainText('saved');await page.click('#permissions');await expect(page.locator('#permissions')).toHaveAttribute('aria-checked','false');
await page.click('[data-view="overview"]');await page.click('#review');await expect(page.locator('#task-error')).toContainText('paused');
await page.click('[data-view="controls"]');await page.click('#permissions');await expect(page.locator('#permissions')).toHaveAttribute('aria-checked','true');
await page.click('[data-view="agents"]');await page.click('[data-credential="folio"]');await page.click('[data-revoke="folio"]');await expect(page.locator('.agent-card').first()).toContainText('Revoked');
await page.click('[data-credential="folio"]');await page.click('[data-revoke="folio"]');await expect(page.locator('.agent-card').first()).toContainText('Verified');
await page.click('[data-view="overview"]');await page.waitForFunction(()=>getComputedStyle(document.querySelector('.activity-panel')).opacity==='1');
await page.screenshot({path:'tmp/screenshots/desktop.png',fullPage:true});
await page.setViewportSize({width:390,height:844});await page.screenshot({path:'tmp/screenshots/mobile.png',fullPage:true});
expect(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)).toBe(false);
await page.emulateMedia({reducedMotion:'reduce'});await page.reload({waitUntil:'networkidle'});await page.locator('#review').waitFor();
expect(await page.locator('canvas').count()).toBe(1);
expect(errors).toEqual([]);
console.log('PASS: custom invoice extraction, signed receipts, persistence, approvals, rejection, budgets, permissions, credential revocation, desktop, mobile, reduced motion.');
}finally{await browser.close();await server.close()}

