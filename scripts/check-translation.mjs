import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { fileURLToPath } from 'node:url';
let base = process.env.TRANSLATION_BASE_URL;
let browser, server;
async function waitForLanguage(page, language) {
 try {
  await page.waitForFunction(code => {
   const select = document.querySelector('.language-selector select');
   return select?.value === code && !select.disabled;
  }, language, { timeout: 60000 });
 } catch (error) {
  throw new Error(`${page.url()}: ${await page.locator('.language-selector').innerText()}`, { cause: error });
 }
}
(async () => {
 if (!base) {
  server = await createServer({
   root: fileURLToPath(new URL('../client/', import.meta.url)),
   configFile: fileURLToPath(new URL('../client/vite.config.js', import.meta.url)),
   server: { host: '127.0.0.1', port: 0 }, logLevel: 'silent',
  });
  await server.listen();
  base = 'http://127.0.0.1:' + server.httpServer.address().port;
 }
 browser = await chromium.launch({
  channel: process.env.TRANSLATION_BROWSER_CHANNEL || (process.platform === 'win32' ? 'msedge' : undefined),
  headless: true,
 });
 for (const language of ['fr','es','pt','zh-CN','de','ru']) {
  const context=await browser.newContext(); const page=await context.newPage();
  const errors=[]; page.on('pageerror',e=>errors.push(e.message));
  if (language === 'fr') {
   // Reproduce slow language-list loading: a select can exist while still empty.
   await page.route('**/v1/supportedLanguages*', async route => {
    await new Promise(resolve => setTimeout(resolve, 1500));
    await route.continue();
   });
  }
  await page.goto(base+'/academic-staff');
  const selector=page.getByRole('combobox',{name:'Choose page language'});
  await selector.selectOption(language);
  await waitForLanguage(page, language);
  await page.waitForFunction(() => document.querySelector('h1')?.textContent !== 'Academic Staff', null, {timeout:30000});
  const heading=await page.locator('h1').innerText();
  assert.notEqual(heading,'Academic Staff');
  assert.equal(await selector.inputValue(),language);
  assert.equal(await page.getByRole('alert').count(),0);
  console.log('PASS real translation',language,heading);
  if(language==='fr') {
   await page.getByRole('button',{name:'Langues',exact:true}).click();
   await page.waitForTimeout(1000);
   const card=page.locator('.person-card').first(); await card.click();
   await page.getByRole('dialog').waitFor();
   await page.locator('.profile__close').click();
   console.log('PASS translated staff filter and profile');
   await page.locator('footer a[href="/contact-us"]').first().click();
   await page.waitForURL('**/contact-us');
   await waitForLanguage(page, 'fr');
   assert.equal(await selector.inputValue(),'fr');
   console.log('PASS language preserved on navigation',await page.locator('h1').innerText());
   await selector.selectOption('es');
   await waitForLanguage(page, 'es');
   assert.equal(await selector.inputValue(),'es');
   console.log('PASS French to Spanish');
   await selector.selectOption('en');
   await page.waitForFunction(()=>document.querySelector('.language-selector select')?.value==='en'&&!document.querySelector('html.translated-ltr'));
   assert.equal(await selector.inputValue(),'en');
   console.log('PASS return to English');
  }
  assert.deepEqual(errors,[]);
  await context.close();
 }
 for (const route of ['/', '/library']) {
  const context = await browser.newContext(); const page = await context.newPage();
  const errors = []; page.on('pageerror', error => errors.push(error.message));
  await page.goto(base + route);
  const heading = await page.locator('h1').innerText();
  await page.getByRole('combobox', { name: 'Choose page language' }).selectOption('fr');
  await waitForLanguage(page, 'fr');
  await page.waitForFunction(original => document.querySelector('h1')?.textContent !== original, heading, { timeout: 30000 });
  // The homepage's rotating content must keep working after Google changes text.
  if (route === '/') await page.waitForTimeout(9000);
  assert.deepEqual(errors, []);
  console.log('PASS translated page and interactive updates', route);
  await context.close();
 }
 const context=await browser.newContext(); const page=await context.newPage();
 await page.route('**/v1/translateHtml*',route=>route.abort());
 await page.goto(base+'/academic-staff');
 await page.getByRole('combobox',{name:'Choose page language'}).selectOption('fr');
 await page.getByRole('alert').waitFor({timeout:60000});
 assert.equal(await page.getByRole('combobox',{name:'Choose page language'}).inputValue(),'en');
 assert.equal(await page.locator('h1').innerText(),'Academic Staff');
 assert.equal(await page.evaluate(()=>document.cookie.includes('googtrans=/en/fr')),false);
 console.log('PASS blocked API reports failure and keeps English');
 await page.unroute('**/v1/translateHtml*');
 await page.getByRole('combobox',{name:'Choose page language'}).selectOption('fr');
 await waitForLanguage(page, 'fr');
 console.log('PASS retry after API failure');
 await context.close();
 const blocked = await browser.newContext(); const blockedPage = await blocked.newPage();
 await blockedPage.route('**/translate_a/element.js*', route => route.abort());
 await blockedPage.goto(base + '/academic-staff');
 await blockedPage.getByRole('combobox', { name: 'Choose page language' }).selectOption('fr');
 await blockedPage.getByRole('alert').waitFor();
 assert.equal(await blockedPage.getByRole('combobox', { name: 'Choose page language' }).inputValue(), 'en');
 await blockedPage.unroute('**/translate_a/element.js*');
 await blockedPage.getByRole('combobox', { name: 'Choose page language' }).selectOption('fr');
 await waitForLanguage(blockedPage, 'fr');
 console.log('PASS blocked script and retry');
 await blocked.close();
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{await browser?.close(); await server?.close();});
