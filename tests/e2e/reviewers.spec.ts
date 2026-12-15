import { expect, test, type Page } from '@playwright/test';

// Needs a running Supabase stack, an admin account and SUPABASE_SECRET_KEY on
// the server, e.g. E2E_ADMIN_EMAIL=… E2E_ADMIN_PASSWORD=… pnpm test:e2e reviewers
const email = process.env.E2E_ADMIN_EMAIL;
const password = process.env.E2E_ADMIN_PASSWORD;

test.skip(!email || !password, 'Set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD to run the dashboard tests.');
test.describe.configure({ mode: 'serial' });
test.use({ viewport: { width: 1280, height: 900 } });

async function signIn(page: Page, login: string, secret: string, landing: RegExp) {
  await page.goto('/admin/login');
  await page.getByLabel('Email').fill(login);
  await page.getByLabel('Password', { exact: true }).fill(secret);
  await page.locator('main').getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(landing);
}

test('a team reviewer sees only applications and the hackathon, and loses access when removed', async ({ page, browser }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'Writes shared data; run once.');
  const reviewerEmail = `playwright-reviewer-${Date.now()}@example.test`;

  await signIn(page, email!, password!, /\/admin$/);
  await page.goto('/admin/team');
  await page.getByLabel('Name').fill('Playwright Reviewer');
  await page.getByLabel('Email').fill(reviewerEmail);
  const teams = page.getByRole('group', { name: 'Teams' });
  // Not the technical team, which also edits site content (covered below).
  await teams.getByLabel('Design').check();
  await teams.getByLabel('Promotions').check();
  await page.getByLabel('Their year').selectOption('3');
  await page.getByRole('button', { name: 'Add reviewer' }).click();
  const secret = (await page.locator('.admin-secret code').textContent()) ?? '';
  expect(secret).toHaveLength(20);
  await expect(page.locator('.admin-table')).toContainText(reviewerEmail);

  const reviewer = await (await browser.newContext({ baseURL: testInfo.project.use.baseURL })).newPage();
  try {
    await signIn(reviewer, reviewerEmail, secret, /\/admin\/applications$/);
    // Reviewers also see Hackathon (teams read-only, and queries) since #106; a count may follow each name.
    await expect(reviewer.locator('.admin-nav a')).toHaveText([/^Applications/, /^Hackathon/]);
    await expect(reviewer.locator('.admin-page-meta')).toHaveText('All teams · 1st and 2nd year applicants');
    await expect(reviewer.getByRole('link', { name: 'Form & rubric' })).toHaveCount(0);
    for (const path of ['/admin', '/admin/members', '/admin/team', '/admin/applications/settings', '/admin/hackathon/settings', '/admin/announcements', '/admin/events/new', '/admin/activity']) {
      await reviewer.goto(path);
      await expect(reviewer).toHaveURL(/\/admin\/applications$/);
    }
    // A 3rd year sees every junior applicant, whatever their team, and no batchmates or seniors.
    const rows = reviewer.locator('.admin-applications tbody tr');
    await expect(rows.first()).toBeVisible();
    for (const row of await rows.all()) await expect(row).toContainText(/1st year|2nd year/);
    await expect(reviewer.locator('.admin-applications')).not.toContainText(/3rd year|4th year|5th year|Postgraduate/);
  } finally {
    await page.goto('/admin/team');
    await page.getByRole('link', { name: 'Playwright Reviewer' }).first().click();
    await page.getByRole('button', { name: 'Remove reviewer' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
    await expect(page).toHaveURL(/\/admin\/team$/);
  }

  await reviewer.goto('/admin/applications');
  await expect(reviewer).toHaveURL(/\/admin\/login/);
  await expect(page.locator('main')).not.toContainText(reviewerEmail);
});

/** Adds a reviewer on Team access and returns their email and temporary password. */
async function addReviewer(page: Page, name: string, team: string) {
  const reviewerEmail = `playwright-${team.toLowerCase()}-${Date.now()}@example.test`;
  await page.goto('/admin/team');
  await page.getByLabel('Name').fill(name);
  await page.getByLabel('Email').fill(reviewerEmail);
  await page.getByRole('group', { name: 'Teams' }).getByLabel(team).check();
  await page.getByLabel('Their year').selectOption('3');
  await page.getByRole('button', { name: 'Add reviewer' }).click();
  const secret = (await page.locator('.admin-secret code').textContent()) ?? '';
  await expect(page.locator('.admin-table')).toContainText(reviewerEmail);
  return { reviewerEmail, secret };
}

async function removeReviewer(page: Page, name: string) {
  await page.goto('/admin/team');
  await page.getByRole('link', { name }).first().click();
  await page.getByRole('button', { name: 'Remove reviewer' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
  await expect(page).toHaveURL(/\/admin\/team$/);
}

test('a technical team reviewer edits site content, and admins see who did it under Activity', async ({ page, browser }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'Writes shared data; run once.');
  const name = 'Playwright Technical Reviewer';
  await signIn(page, email!, password!, /\/admin$/);
  const { reviewerEmail, secret } = await addReviewer(page, name, 'Technical');

  const reviewer = await (await browser.newContext({ baseURL: testInfo.project.use.baseURL })).newPage();
  try {
    await signIn(reviewer, reviewerEmail, secret, /\/admin\/applications$/);
    await expect(reviewer.locator('.admin-nav a')).toHaveText(['Announcements', 'Events', 'Stories', 'Tech news', 'Instagram', 'Videos', /^Applications/, /^Hackathon/]);
    for (const path of ['/admin', '/admin/members', '/admin/settings', '/admin/activity']) {
      await reviewer.goto(path);
      await expect(reviewer).toHaveURL(/\/admin\/applications$/);
    }

    await reviewer.goto('/admin/events/new');
    await reviewer.getByLabel('Title').fill('Playwright reviewer event');
    await reviewer.getByLabel('Summary').fill('Added by a technical team reviewer.');
    await reviewer.getByLabel('Date').fill('2099-04-01');
    await reviewer.getByLabel('Show on the site').uncheck();
    await reviewer.locator('main').getByRole('button', { name: 'Add event' }).click();
    const row = reviewer.locator('tr', { hasText: 'Playwright reviewer event' });
    await expect(row).toContainText('Draft');
    await row.getByRole('button', { name: 'Delete' }).click();
    await reviewer.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
    await expect(row).toHaveCount(0);

    await page.goto('/admin/activity');
    // The log is kept forever, so earlier runs' lines are there too: match this run's reviewer by email.
    const lines = page.locator('tbody tr', { hasText: reviewerEmail });
    await expect(lines).toHaveCount(2);
    await expect(lines.nth(0)).toContainText('Deleted Playwright reviewer event');
    await expect(lines.nth(1)).toContainText('Added Playwright reviewer event');
    await expect(lines.nth(0)).toContainText(name);
    await expect(lines.nth(0)).toContainText('Reviewer');
    await expect(lines.nth(0)).toContainText('Events');
  } finally {
    await removeReviewer(page, name);
  }
});
