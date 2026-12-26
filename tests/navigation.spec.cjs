const { test, expect } = require('./fixtures.cjs');
const {
  openSite,
  activateSection,
  assertHeaderOffset,
  assertLayout,
  appendCss,
  spacingCss
} = require('./helpers.cjs');

async function expectCurrentSection(page, id) {
  const hashes = (links) => links.evaluateAll((items) => items.map((item) => item.hash));
  const expected = await hashes(page.locator(`nav a[href="#${id}"]`));
  expect(expected.length).toBeGreaterThan(0);
  await expect.poll(() => hashes(page.locator('nav a[aria-current="location"]'))).toEqual(expected);
}

test('[MOD-01] Interventi e Contatti condividono il fondo pagina, anche nella cronologia', async ({
  page
}) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await openSite(page);
  await page.locator('.index a[href="#interventi"]').click();
  await expect(page.locator('footer')).toBeInViewport({ ratio: 0.99 });
  await expectCurrentSection(page, 'interventi');
  await activateSection(page, 'contatti');
  await expectCurrentSection(page, 'contatti');
  await page.goBack();
  await expectCurrentSection(page, 'interventi');
  await page.goForward();
  await expectCurrentSection(page, 'contatti');
});

test('[MOD-01] link diretto, scorrimento libero e riattivazione dello stesso frammento', async ({
  page
}) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await openSite(page, './#interventi');
  await expectCurrentSection(page, 'interventi');
  await page.locator('#esperienze').evaluate((section) => section.scrollIntoView());
  await expectCurrentSection(page, 'esperienze');
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await expectCurrentSection(page, 'contatti');
  await expect(page).toHaveURL(/#interventi$/);
  await activateSection(page, 'interventi');
  await expectCurrentSection(page, 'interventi');
  await page.locator('.top-nav a[href="#contatti"]').click();
  await expectCurrentSection(page, 'contatti');
});

test('[MOD-01] su telefono lo scorrimento oltre Interventi attiva Contatti', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openSite(page);
  await activateSection(page, 'interventi');
  await expectCurrentSection(page, 'interventi');
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await expectCurrentSection(page, 'contatti');
  await expect(page).toHaveURL(/#interventi$/);
});

test('[MOD-04] menu mobile da tastiera, Esc e uscita con Tab', async ({ page, browserName }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openSite(page);
  const toggle = page.getByRole('button', { name: 'Menu delle sezioni' });
  const menu = page.locator('.index');
  const links = menu.locator('a');
  const tab = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab';
  await expect(page.locator('.site-header')).toHaveCSS('height', '64px');
  await expect(menu).toBeHidden();
  await expect(links).toHaveCount(7);
  await page.locator('.contact-link').focus();
  await page.keyboard.press(tab);
  await expect(toggle).toBeFocused();
  await page.keyboard.press('Space');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press(tab);
  await expect(links.first()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(toggle).toBeFocused();
  await page.keyboard.press('Enter');
  for (const link of await links.all()) {
    await page.keyboard.press(tab);
    await expect(link).toBeFocused();
    await expect(link).toBeInViewport({ ratio: 0.99 });
  }
  await page.keyboard.press(tab);
  await expect(page.locator('.explore-link')).toBeFocused();
  await expect(menu).toBeHidden();
});

test('[MOD-04] apertura sul punto di lettura, scelta, chiusura esterna e rotazione', async ({
  page
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openSite(page, './#leadership');
  const menu = page.locator('.index');
  const toggle = page.locator('.menu-toggle');
  const position = await page.evaluate(() => scrollY);
  const button = await toggle.boundingBox();
  // Click in place: locator.click() can scroll a sticky header into the center of the page.
  const open = () => page.mouse.click(button.x + button.width / 2, button.y + button.height / 2);
  await open();
  await expect(menu).toBeVisible();
  await expectCurrentSection(page, 'leadership');
  expect(await page.evaluate(() => scrollY)).toBe(position);
  await page.mouse.click(6, 160);
  await expect(menu).toBeHidden();
  expect(await page.evaluate(() => scrollY)).toBe(position);
  await open();
  await menu.locator('[href="#competenze"]').click();
  await expect(menu).toBeHidden();
  await expect(page).toHaveURL(/#competenze$/);
  await expectCurrentSection(page, 'competenze');
  await open();
  await expect(menu).toBeVisible();
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(toggle).toBeHidden();
  await expect(menu).not.toHaveAttribute('popover');
  await expect(menu).toBeVisible();
  await expect(page.locator('.site-header')).toHaveCSS('height', '80px');
  await assertHeaderOffset(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(toggle).toBeVisible();
  await expect(menu).toBeHidden();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await activateSection(page, 'interventi');
  await expectCurrentSection(page, 'interventi');
  await expect(menu).toBeHidden();
});

test('[MOD-04] menu scorrevole, testo al 200% e spaziatura', async ({ page }, testInfo) => {
  await appendCss(page, 'html { font-size: 200%; }' + spacingCss);
  const menu = page.locator('.index');
  const toggle = page.locator('.menu-toggle');
  for (const [width, height] of [
    [320, 568],
    [844, 390]
  ]) {
    await page.setViewportSize({ width, height });
    await openSite(page, './#contatti');
    await assertHeaderOffset(page);
    await toggle.focus();
    await page.keyboard.press('Enter');
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(menu).toBeInViewport({ ratio: 0.99 });
    await expect(menu.locator('[href="#contatti"]')).toBeInViewport({ ratio: 0.99 });
    await assertLayout(page, testInfo);
    await menu.locator('[href="#profilo"]').click();
    await expect(menu).toBeHidden();
    await expectCurrentSection(page, 'profilo');
  }
});

test('[MOD-04] indice in pagina nei browser privi di popover', async ({ page }) => {
  await page.addInitScript(() => {
    delete HTMLButtonElement.prototype.popoverTargetElement;
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await openSite(page);
  await expect(page.locator('.menu-toggle')).toBeHidden();
  await expect(page.locator('.index nav a:visible')).toHaveCount(7);
  await activateSection(page, 'formazione');
});

test('[CP-02] ultima sezione corrente senza Array.at', async ({ page }) => {
  await page.addInitScript(() => {
    delete Array.prototype.at;
  });
  await openSite(page);
  expect(await page.evaluate(() => typeof Array.prototype.at)).toBe('undefined');
  const ids = await page
    .locator('.resume-section, .contact-section')
    .evaluateAll((sections) => sections.map((section) => section.id));
  for (const id of ids) {
    await activateSection(page, id);
    await expect(page.locator(`.index a[href="#${id}"]`)).toHaveAttribute(
      'aria-current',
      'location'
    );
  }
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await expect(page.locator('.index a[href="#contatti"]')).toHaveAttribute(
    'aria-current',
    'location'
  );
});

const incompleteTemplates = [
  {
    name: 'header',
    absent: '.site-header',
    transform: (html) => html.replace(/<header\b[\s\S]*?<\/header>/, '')
  },
  {
    name: 'indice',
    absent: '.index',
    transform: (html) => html.replace(/<aside\b[^>]*\bclass="index"[^>]*>[\s\S]*?<\/aside>/, '')
  },
  {
    name: 'footer',
    absent: 'footer',
    transform: (html) => html.replace(/<footer\b[\s\S]*?<\/footer>/, '')
  },
  // Retain the fragment targets while removing the classes used by the enhancement.
  {
    name: 'sezioni',
    absent: '.resume-section, .contact-section',
    transform: (html) =>
      html
        .replace(/\bresume-section\b/g, 'other-section')
        .replace(/\bcontact-section\b/g, 'other-contact')
  }
];
for (const template of incompleteTemplates) {
  test(`[CLN-03] template senza ${template.name}: link nativi utilizzabili`, async ({ page }) => {
    await page.route('**/cv/', async (route) => {
      const response = await route.fetch();
      await route.fulfill({ response, body: template.transform(await response.text()) });
    });
    await openSite(page);
    await expect(page.locator(template.absent)).toHaveCount(0);
    await expect(page.locator('h1')).toHaveText(/Mirko\s*Petrucci/);
    await page.locator('a[href="#profilo"]').first().focus();
    await page.keyboard.press('Enter');
    await expect.poll(() => page.evaluate(() => location.hash)).toBe('#profilo');
    await expect(page.locator('#profilo')).toBeVisible();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() =>
      window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
    );
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    );
    await expect(page.locator('[aria-current]')).toHaveCount(0);
    // The page fixture also rejects any exception from initialization or later events.
  });
}

test('[CLN-05] aggiornamenti accorpati senza riscrivere la voce corrente', async ({
  page
}, testInfo) => {
  await page.addInitScript(() => {
    window.__navWork = {
      enabled: false,
      headerReads: 0,
      indexReads: 0,
      sectionReads: 0,
      observerCreations: 0,
      ariaMutations: 0,
      styleMutations: 0
    };
    const measure = Element.prototype.getBoundingClientRect;
    Element.prototype.getBoundingClientRect = function (...args) {
      const work = window.__navWork;
      if (work.enabled) {
        if (this.matches('.site-header')) work.headerReads++;
        if (this.matches('.index')) work.indexReads++;
        if (this.matches('.resume-section, .contact-section')) work.sectionReads++;
      }
      return measure.apply(this, args);
    };
    const NativeObserver = window.IntersectionObserver;
    window.IntersectionObserver = class extends NativeObserver {
      constructor(callback, options) {
        super(callback, options);
        if (window.__navWork.enabled) window.__navWork.observerCreations++;
      }
    };
    new MutationObserver((records) => {
      if (!window.__navWork.enabled) return;
      for (const record of records) {
        if (record.attributeName === 'aria-current') window.__navWork.ariaMutations++;
        if (
          record.attributeName === 'style' &&
          (record.target.matches('html') || record.target.matches('.index'))
        )
          window.__navWork.styleMutations++;
      }
    }).observe(document, {
      subtree: true,
      attributes: true,
      attributeFilter: ['aria-current', 'style']
    });
  });
  await openSite(page);
  await activateSection(page, 'esperienze');
  await expect(page.locator('.index a[href="#esperienze"]')).toHaveAttribute(
    'aria-current',
    'location'
  );
  // Let real observer/font deliveries settle before measuring the isolated event burst.
  await page.evaluate(
    () =>
      new Promise((resolve) => {
        let frames = 6;
        const settle = () => (--frames ? requestAnimationFrame(settle) : resolve());
        requestAnimationFrame(settle);
      })
  );
  const work = await page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => {
          window.__navWork.enabled = true;
          for (let i = 0; i < 20; i++) {
            window.dispatchEvent(new Event('resize'));
            window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
            document.fonts.dispatchEvent(new Event('loadingdone'));
          }
          requestAnimationFrame(() =>
            requestAnimationFrame(() => {
              window.__navWork.enabled = false;
              resolve({ ...window.__navWork });
            })
          );
        })
      )
  );
  await testInfo.attach('navigation-work', {
    body: JSON.stringify(work, null, 2),
    contentType: 'application/json'
  });
  expect(work.sectionReads, 'One section scan for the event burst').toBe(7);
  expect(work.headerReads, 'One header measurement for the event burst').toBe(1);
  expect(work.indexReads, 'One index measurement for the event burst').toBe(1);
  expect(work.observerCreations, 'Reuse observers when geometry is unchanged').toBe(0);
  expect(work.ariaMutations, 'Unchanged aria-current must not be rewritten').toBe(0);
  expect(work.styleMutations, 'Unchanged geometry must not rewrite styles').toBe(0);
  await expect(page.locator('.index a[href="#esperienze"]')).toHaveAttribute(
    'aria-current',
    'location'
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await assertHeaderOffset(page);
  await activateSection(page, 'competenze');
  await expect(page.locator('.index a[href="#competenze"]')).toHaveAttribute(
    'aria-current',
    'location'
  );
});
