const { chromium } = require('C:/Users/auction/Desktop/inclusign/Inclusign_website/node_modules/.pnpm/playwright-core@1.66.0/node_modules/playwright-core');
const path = require('path');
const fs = require('fs');

const OUT = __dirname;
const BASE = 'http://127.0.0.1:4180';
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';

function ok(condition, message) {
  if (!condition) throw new Error('ASSERT FAILED: ' + message);
  console.log('  PASS  ' + message);
}

(async () => {
  const browser = await chromium.launch({ executablePath: EDGE, headless: true });
  const errors = [];
  const context = await browser.newContext({ viewport: { width: 440, height: 920 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push('console: ' + msg.text()); });
  const shot = async (name) => page.screenshot({ path: path.join(OUT, name), fullPage: false });

  /* ================= PARENT APP ================= */
  console.log('\n== Parent app: demo sign in and home ==');
  await page.goto(BASE + '/parent/home', { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  ok(page.url().endsWith('/parent/sign-in'), 'unauthenticated /parent/home redirects to /parent/sign-in');
  ok(await page.locator('.demo-access').isVisible(), 'demo access card is shown on parent sign-in');
  await shot('01-parent-signin.png');
  await page.getByRole('button', { name: 'Open the demo family' }).click();
  await page.waitForURL('**/parent/home', { timeout: 10000 });
  await page.waitForTimeout(700);
  ok((await page.locator('.parent-greeting').innerText()).includes('Maya'), 'demo parent signs in and sees greeting');
  ok((await page.locator('.parent-baby-btn__name').innerText()) === 'Noah', 'demo baby Noah is loaded');
  ok((await page.locator('.diaper-update-card__headline').innerText()).includes('Time for a fresh start'), 'moisture alert is visible on home');
  await shot('02-parent-home.png');

  console.log('\n== Parent app: log a diaper change ==');
  await page.getByRole('button', { name: 'Check diaper' }).click();
  await page.waitForURL('**/parent/diaper');
  await page.waitForTimeout(400);
  await shot('03-parent-diaper-care.png');
  await page.getByRole('button', { name: 'Log a diaper change' }).click();
  await page.waitForURL('**/parent/log-change');
  await page.waitForTimeout(300);
  await page.locator('label').filter({ hasText: 'Skin checked' }).click();
  await page.locator('#care-notes').fill('Skin looked calm. Noah was comfortable after the change.');
  await shot('04-parent-log-change.png');
  await page.getByRole('button', { name: 'Save change' }).click();
  await page.waitForURL('**/parent/diaper');
  await page.waitForTimeout(500);
  ok((await page.locator('.diaper-update-card__headline').innerText()).includes('Comfortable & dry'), 'logging a change clears the moisture state');
  ok(await page.getByText('All clear').first().isVisible(), 'diaper care now shows All clear');
  await shot('05-parent-diaper-dry.png');

  console.log('\n== Parent app: journal, feeds and sleep ==');
  await page.locator('nav[aria-label="Parent app navigation"]').getByRole('button', { name: 'Updates', exact: true }).click();
  await page.waitForURL('**/parent/updates');
  await page.waitForTimeout(400);
  ok(await page.getByText('Diaper change logged').first().isVisible(), 'the updates screen includes the new change notification');
  await shot('06-parent-updates.png');
  await page.locator('nav[aria-label="Parent app navigation"]').getByRole('button', { name: 'Journal', exact: true }).click();
  await page.waitForURL('**/parent/journal');
  await page.waitForTimeout(400);
  await shot('07-parent-journal.png');
  const beforeEntries = await page.locator('.journal-entry').count();
  await page.getByRole('button', { name: 'Add care entry' }).click();
  await page.waitForTimeout(250);
  await shot('08-parent-journal-add.png');
  await page.getByRole('button', { name: 'Log feed (ml)' }).click();
  await page.waitForTimeout(400);
  const afterFeed = await page.locator('.journal-entry').count();
  ok(afterFeed === beforeEntries + 1, 'logging a feed adds a journal entry (' + beforeEntries + ' -> ' + afterFeed + ')');
  await page.getByRole('button', { name: 'Add care entry' }).click();
  await page.getByRole('button', { name: 'Log nap' }).click();
  await page.waitForTimeout(400);
  ok((await page.locator('.journal-entry').count()) === afterFeed + 1, 'logging a nap adds a journal entry');
  await shot('09-parent-journal-after-adds.png');
  await page.locator('nav[aria-label="Parent app navigation"]').getByRole('button', { name: 'Home', exact: true }).click();
  await page.waitForURL('**/parent/home');
  await page.waitForTimeout(400);
  ok((await page.locator('.diaper-update-card__headline').innerText()).includes('All clear for now'), 'home reflects the cleared moisture status');
  const tileNums = await page.locator('.parent-stat-tile__num').allInnerTexts();
  ok(tileNums[0] === '5', 'diaper change count increments to 5 (got ' + tileNums.join(', ') + ')');
  ok(tileNums[1] === '5', 'feed count increments to 5');
  ok(tileNums[2] === '5h 55m', 'sleep total updates to 5h 55m (got ' + tileNums[2] + ')');
  await shot('10-parent-home-clear.png');

  console.log('\n== Parent app: family profile edit ==');
  await page.locator('nav[aria-label="Parent app navigation"]').getByRole('button', { name: 'Profile', exact: true }).click();
  await page.waitForURL('**/parent/profile');
  await page.waitForTimeout(350);
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  await page.waitForURL('**/parent/edit-profile');
  await page.locator('#edit-name').fill('Maya Okafor');
  await page.locator('#edit-phone').fill('+1 555 010 2044');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await page.waitForURL('**/parent/profile');
  await page.waitForTimeout(350);
  ok(await page.getByRole('heading', { name: 'Maya Okafor' }).isVisible(), 'profile edit updates the displayed parent name');
  await shot('11-parent-profile.png');
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('cini-smart-diaper:demo:v1')));
  ok(stored.parentAccounts[0].name === 'Maya Okafor', 'profile edit is persisted in the browser demo database');
  ok(Object.prototype.hasOwnProperty.call(stored.parentBabies[0], 'accountId'), 'account ownership is persisted in the demo store');

  console.log('\n== Parent app: sign out, create a new account and add a baby ==');
  await page.getByRole('button', { name: 'Sign out' }).click();
  await page.waitForURL('**/parent/sign-in');
  await page.waitForTimeout(300);
  await page.locator('.parent-auth [role="tab"]').filter({ hasText: 'Create account' }).click();
  await page.waitForTimeout(250);
  ok(!(await page.locator('.demo-access').isVisible().catch(() => false)), 'demo card is hidden in create-account mode');
  await page.locator('#create-name').fill('Ava Parent');
  await page.locator('#create-email').fill('ava.parent@example.com');
  await page.locator('#create-password').fill('LittleOne88');
  await page.locator('#create-confirm').fill('LittleOne88');
  await shot('12-parent-create-account.png');
  await page.locator('form button[type="submit"]').click();
  await page.waitForURL('**/parent/home', { timeout: 10000 });
  await page.waitForTimeout(500);
  ok((await page.locator('.parent-greeting').innerText()).includes('Ava'), 'new parent account signs in with their own name');
  ok(await page.getByRole('heading', { name: 'Add your first baby' }).isVisible(), 'new parent sees the first-baby empty state');
  await shot('13-parent-empty-home.png');
  await page.getByRole('button', { name: 'Add baby' }).click();
  await page.waitForTimeout(250);
  await page.locator('#new-baby-name').fill('Ava');
  await page.locator('#new-baby-birth').fill('Born today');
  await shot('14-parent-add-baby.png');
  await page.getByRole('button', { name: 'Save baby' }).click();
  await page.waitForTimeout(800);
  ok((await page.locator('.parent-baby-btn__name').innerText()) === 'Ava', 'the new baby appears on the home screen');
  ok((await page.locator('.diaper-update-card__headline').innerText()).includes('All clear for now'), 'a new baby starts with a dry status');
  await shot('15-parent-new-baby-home.png');

  // Reload to verify the new account + baby persist across browser reloads.
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForURL('**/parent/sign-in');
  await page.waitForTimeout(400);
  await page.locator('#parent-email').fill('ava.parent@example.com');
  await page.locator('#parent-password').fill('LittleOne88');
  await page.locator('form button[type="submit"]').click();
  await page.waitForURL('**/parent/home', { timeout: 10000 });
  await page.waitForTimeout(700);
  ok((await page.locator('.parent-greeting').innerText()).includes('Ava'), 'the new parent account persists after a full reload');
  ok((await page.locator('.parent-baby-btn__name').innerText()) === 'Ava', 'the added baby persists after a full reload');

  /* ================= STAFF APP ================= */
  console.log('\n== Staff app: demo sign in and authorized babies ==');
  await page.goto(BASE + '/staff/babies', { waitUntil: 'networkidle' });
  await page.waitForURL('**/staff/sign-in');
  await page.waitForTimeout(400);
  ok(await page.locator('.demo-access').isVisible(), 'demo access card is shown on staff sign-in');
  await shot('16-staff-signin.png');
  await page.getByRole('button', { name: 'Open the demo NICU workspace' }).click();
  await page.waitForURL('**/staff/babies', { timeout: 10000 });
  await page.waitForTimeout(700);
  ok((await page.locator('.baby-card__id').count()) === 3, 'demo NICU workspace lists three authorized babies');
  const pinnedIds = await page.locator('.cini-card--staff-pinned .baby-card__id').allInnerTexts();
  ok(pinnedIds.includes('NICU-B04-892') && pinnedIds.includes('NICU-B11-704'), 'babies with active alerts are pinned');
  await shot('17-staff-babies.png');

  await page.getByRole('button', { name: 'Open dashboard for NICU-B04-892' }).click();
  await page.waitForURL('**/staff/dashboard');
  await page.waitForTimeout(500);
  ok(await page.getByText('High Level —').isVisible(), 'baby dashboard shows high moisture alert for baby 892');
  await shot('18-staff-dashboard-alert.png');

  console.log('\n== Staff app: confirm care resolves the moisture alert ==');
  await page.getByRole('button', { name: 'Confirm Check / Change' }).click();
  await page.waitForURL('**/staff/timeline?care=1');
  await page.waitForTimeout(400);
  ok(await page.getByRole('heading', { name: 'Confirm care' }).isVisible(), 'the care confirmation sheet opens');
  await page.locator('.care-check-row').filter({ hasText: 'Diaper changed' }).click();
  await page.locator('.care-check-row').filter({ hasText: 'Diaper checked' }).click();
  await page.locator('.care-check-row').filter({ hasText: 'Skin integrity inspected' }).click();
  await shot('19-staff-confirm-care.png');
  await page.getByRole('button', { name: 'Save & Timestamp' }).click();
  await page.waitForTimeout(700);
  ok(await page.getByText('Saved ·', { exact: false }).isVisible(), 'care record is saved and receipt is shown');
  ok(await page.getByRole('heading', { name: 'Confirm care' }).isHidden(), 'care sheet closes after saving');
  await shot('20-staff-timeline-saved.png');
  await page.getByRole('button', { name: 'Back to Baby dashboard' }).click();
  await page.waitForURL('**/staff/dashboard');
  await page.waitForTimeout(500);
  ok(await page.getByText('Dry — Normal').isVisible(), 'dashboard returns to dry after the change');
  await page.locator('nav[aria-label="Staff workspace navigation"]').getByRole('button', { name: /Alerts/ }).click();
  await page.waitForURL('**/staff/alerts');
  await page.waitForTimeout(500);
  ok(await page.getByText('No active care alerts.').isVisible(), 'active care alert is resolved after recording care');
  ok(await page.getByText('Active (1)').isVisible(), 'one active technical alert remains');
  await shot('21-staff-alerts-after-care.png');

  console.log('\n== Staff app: re-pair garment sensor resolves technical alert ==');
  await page.locator('nav[aria-label="Staff workspace navigation"]').getByRole('button', { name: 'Dashboard', exact: true }).click();
  await page.waitForURL('**/staff/babies');
  await page.waitForTimeout(350);
  await page.getByRole('button', { name: 'Open dashboard for NICU-B11-704' }).click();
  await page.waitForURL('**/staff/dashboard');
  await page.waitForTimeout(500);
  ok(await page.getByText('Garment offline').isVisible(), 'baby 704 shows garment offline state');
  await shot('22-staff-dashboard-offline.png');
  await page.locator('nav[aria-label="Staff workspace navigation"]').getByRole('button', { name: 'Devices', exact: true }).click();
  await page.waitForURL('**/staff/devices');
  await page.waitForTimeout(500);
  const garmentCard = page.locator('.device-card').nth(1);
  ok(await garmentCard.getByText('Disconnected').first().isVisible(), 'smart garment starts disconnected');
  await garmentCard.getByRole('button', { name: 'Pair / Swap Sensor' }).click();
  await page.waitForTimeout(300);
  ok(await page.getByRole('heading', { name: 'Confirm bedside pairing' }).isVisible(), 'pairing confirmation sheet opens');
  await shot('23-staff-pairing-sheet.png');
  await page.getByRole('button', { name: 'Confirm Pair / Swap' }).click();
  await page.waitForTimeout(600);
  ok(await garmentCard.getByText('Connected').first().isVisible(), 'garment shows connected after pairing');
  await shot('24-staff-devices-connected.png');
  await page.locator('nav[aria-label="Staff workspace navigation"]').getByRole('button', { name: /Alerts/ }).click();
  await page.waitForURL('**/staff/alerts');
  await page.waitForTimeout(500);
  ok(await page.getByText('Active (0)').isVisible(), 'all active alerts are cleared after re-pairing');
  await page.getByRole('tab', { name: 'Resolved' }).click();
  await page.waitForTimeout(350);
  ok(await page.getByText('Sensor connection lost').isVisible(), 'resolved technical alert appears in the resolved list');
  await shot('25-staff-alerts-resolved.png');

  await page.getByRole('button', { name: 'Staff account menu' }).click();
  await page.waitForTimeout(200);
  await page.getByRole('button', { name: 'Sign out' }).click();
  await page.waitForURL('**/staff/sign-in');
  await page.waitForTimeout(350);
  ok(await page.locator('.demo-access').isVisible(), 'staff sign-out returns to sign-in');

  // Ensure there are no broken local images on key screens.
  const broken = await page.evaluate(() => Array.from(document.images).filter((img) => img.src && !img.src.includes('fonts.googleapis') && img.complete && img.naturalWidth === 0).map((img) => img.src));
  ok(broken.length === 0, 'no broken images on the final screen (' + broken.join(', ') + ')');

  await context.close();

  /* ================= STANDALONE LANDING V2 ================= */
  console.log('\n== Redesigned standalone landing preview ==');
  const landCtx = await browser.newContext({ viewport: { width: 1440, height: 950 }, deviceScaleFactor: 1 });
  const land = await landCtx.newPage();
  land.on('pageerror', (e) => errors.push('landing pageerror: ' + e.message));
  land.on('console', (m) => { if (m.type() === 'error') errors.push('landing console: ' + m.text()); });
  await land.goto(BASE + '/landing-pages/index.html', { waitUntil: 'networkidle' });
  await land.waitForTimeout(1200);
  ok((await land.title()).includes('CINI'), 'redesigned landing loads from the production build');
  await land.screenshot({ path: path.join(OUT, 'landing-v2-desktop-hero.png') });
  const landH = await land.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < landH; y += 680) {
    await land.evaluate((v) => window.scrollTo(0, v), y);
    await land.waitForTimeout(100);
  }
  await land.evaluate(() => window.scrollTo(0, 0));
  await land.waitForTimeout(400);
  await land.screenshot({ path: path.join(OUT, 'landing-v2-desktop-full.png'), fullPage: true });
  const landMetrics = await land.evaluate(() => ({ scrollW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth, h: document.documentElement.scrollHeight }));
  ok(landMetrics.scrollW === landMetrics.clientW, 'redesigned landing has no horizontal overflow on desktop');
  // check interactive tab switch
  await land.evaluate(() => document.getElementById('app').scrollIntoView({ block: 'start', behavior: 'instant' }));
  await land.waitForTimeout(500);
  await land.locator('#tab-journal').click();
  await land.waitForTimeout(600);
  ok(await land.locator('#panel-journal').evaluate((el) => el.classList.contains('is-active')), 'landing app tabs still switch in the production bundle');
  await land.screenshot({ path: path.join(OUT, 'landing-v2-showcase-journal.png') });
  await landCtx.close();

  const mobCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const mob = await mobCtx.newPage();
  await mob.goto(BASE + '/landing-pages/index.html', { waitUntil: 'networkidle' });
  await mob.waitForTimeout(1000);
  await mob.screenshot({ path: path.join(OUT, 'landing-v2-mobile-hero.png') });
  const mobileMetrics = await mob.evaluate(() => ({ scrollW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth }));
  ok(mobileMetrics.scrollW === mobileMetrics.clientW, 'redesigned landing has no horizontal overflow on mobile');
  const mobH = await mob.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < mobH; y += 640) {
    await mob.evaluate((v) => window.scrollTo(0, v), y);
    await mob.waitForTimeout(90);
  }
  await mob.evaluate(() => window.scrollTo(0, 0));
  await mob.waitForTimeout(350);
  await mob.screenshot({ path: path.join(OUT, 'landing-v2-mobile-full.png'), fullPage: true });
  await mobCtx.close();

  console.log('\nConsole/page errors:', errors.length ? errors : 'none');
  await browser.close();
  if (errors.length) {
    console.log('Completed with recorded console errors.');
  }
})().catch((e) => { console.error(e); process.exit(1); });
