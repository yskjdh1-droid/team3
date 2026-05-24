import { chromium } from 'playwright';

const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
  console.log(`[OK] ${message}`);
}

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
const errors = [];

page.on('pageerror', (error) => errors.push(error.message));
page.on('console', (message) => {
  if (message.type() === 'error') {
    errors.push(message.text());
  }
});

try {
  await page.goto(`${frontendUrl}/login`, { waitUntil: 'networkidle' });
  await page.getByPlaceholder('이메일').fill('user@test.com');
  await page.getByPlaceholder('비밀번호').fill('user1234');
  await page.getByRole('button', { name: '로그인' }).click();
  await page.waitForURL(`${frontendUrl}/`, { timeout: 10000 });
  await page.waitForSelector('text=대시보드', { timeout: 10000 });
  assert(await page.locator('text=최고 매칭률').count() > 0, 'USER dashboard rendered after JWT login');

  await page.goto(`${frontendUrl}/jobs`, { waitUntil: 'networkidle' });
  assert(await page.locator('text=100%').count() > 0, 'job match rate is visible in UI');

  await page.goto(`${frontendUrl}/projects`, { waitUntil: 'networkidle' });
  assert(await page.locator('text=도서 대여 관리 시스템').count() > 0, 'seed project list is visible in UI');
  assert(await page.locator('text=포트폴리오 관리 시스템').count() > 0, 'second seed project is visible in UI');

  await page.goto(`${frontendUrl}/skills`, { waitUntil: 'networkidle' });
  assert(await page.locator('text=Java').count() > 0, 'seed user skill Java is visible in UI');
  assert(await page.locator('text=GitHub').count() > 0, 'seed user skill GitHub is visible in UI');

  await page.goto(`${frontendUrl}/admin/jobs`, { waitUntil: 'networkidle' });
  assert(await page.locator('text=접근 거부').count() > 0, 'USER is blocked from admin page');

  await page.goto(`${frontendUrl}/portfolio/1`, { waitUntil: 'networkidle' });
  assert(await page.locator('text=PDF 내보내기').count() > 0, 'portfolio detail PDF export button is visible');

  await page.evaluate(() => {
    localStorage.clear();
  });
  await page.goto(`${frontendUrl}/login`, { waitUntil: 'networkidle' });
  await page.getByPlaceholder('이메일').fill('admin@test.com');
  await page.getByPlaceholder('비밀번호').fill('admin1234');
  await page.getByRole('button', { name: '로그인' }).click();
  await page.waitForURL(`${frontendUrl}/`, { timeout: 10000 });
  await page.goto(`${frontendUrl}/admin/users`, { waitUntil: 'networkidle' });
  assert(await page.locator('text=admin@test.com').count() > 0, 'ADMIN user list page rendered');
  assert(await page.locator('text=user@test.com').count() > 0, 'seed USER appears on admin user page');

  assert(errors.length === 0, `no browser runtime errors (${errors.join('; ')})`);
} finally {
  await browser.close();
}
