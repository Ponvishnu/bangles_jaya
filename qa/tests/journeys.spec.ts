import { test, expect } from '@playwright/test';

const sameOrigin = { Origin: 'http://127.0.0.1:3111' };

test('homepage uses a click-driven stage for real featured products', async ({ page, request }) => {
  const products = await (await request.get('/api/products')).json();
  const featured = products.filter((product: any) => product.featured).slice(0, 5);
  expect(featured.length).toBeGreaterThan(1);

  await page.goto('/');
  await expect(page.locator('.featured-product-stage')).toBeVisible();
  await expect(page.locator('.brand-ribbon')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Previous featured product' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Next featured product' })).toBeVisible();
  await expect(page.locator('.featured-stage-copy h1')).toHaveText(featured[0].name);

  await page.getByRole('button', { name: 'Next featured product' }).click();
  await expect(page.locator('.featured-stage-copy h1')).toHaveText(featured[1].name);
  await expect(page.locator('.featured-stage-copy')).toContainText(`₹${featured[1].price.toLocaleString('en-IN')}`);
  await expect(page.getByRole('link', { name: /View product/ })).toHaveAttribute('href', `/product/${featured[1].slug}`);
});

test('shopper text search finds products by name', async ({ page }) => {
  await page.goto('/bangles');
  await page.getByRole('searchbox', { name: 'Search products' }).fill('Rose Silk Stack');
  await expect(page.getByRole('heading', { name: 'Rose Silk Stack' })).toBeVisible();
  await expect(page.locator('.product-card')).toHaveCount(1);
});

test('checkout reserves stock and demo completion releases it', async ({ request }) => {
  const products = await (await request.get('/api/products')).json();
  const product = products.find((item: any) => item.slug === 'temple-bloom-bridal-set');
  expect(product).toBeTruthy();

  const created = await request.post('/api/orders', {
    headers: sameOrigin,
    data: {
      name: 'Inventory Check', phone: '9876543222', email: `stock-${Date.now()}@example.test`,
      address: '22 Inventory Lane, Chennai, Tamil Nadu 600002', items: [{ slug: product.slug, quantity: 2 }],
    },
  });
  expect(created.status()).toBe(201);
  const order = await created.json();
  const afterReservation = await (await request.get('/api/products')).json();
  expect(afterReservation.find((item: any) => item.slug === product.slug).stock).toBe(product.stock - 2);

  const completed = await request.post(`/api/orders/${order.id}/demo-payment`, { headers: sameOrigin });
  expect(completed.ok()).toBeTruthy();
  const afterRelease = await (await request.get('/api/products')).json();
  expect(afterRelease.find((item: any) => item.slug === product.slug).stock).toBe(product.stock);
});

test('checkout rejects a quantity above available stock', async ({ request }) => {
  const result = await request.post('/api/orders', {
    headers: sameOrigin,
    data: {
      name: 'Out Of Stock', phone: '9876543223', email: `stock-out-${Date.now()}@example.test`,
      address: '24 Inventory Lane, Chennai, Tamil Nadu 600002', items: [{ slug: 'temple-bloom-bridal-set', quantity: 20 }],
    },
  });
  expect(result.status()).toBe(409);
  expect((await result.json()).error).toContain('out of stock');
});

test('shopper customizes a product, reviews delivery details, and confirms offline payment', async ({ page }) => {
  await page.goto('/product/temple-bloom-bridal-set');
  for (let step = 0; step < 3; step++) await page.getByRole('button', { name: /Next/ }).click();
  await page.locator('.customizer-controls .button').last().click();
  await expect(page).toHaveURL(/\/cart$/);
  await page.getByRole('link', { name: /Continue to checkout/ }).click();
  await page.getByLabel('Full name *').fill('Demo Shopper');
  await page.getByLabel('Phone number *').fill('9876543210');
  await page.getByLabel('Email *').fill(`shopper-${Date.now()}@example.test`);
  await page.getByLabel(/Delivery address/).fill('12 Demo Street, Chennai, Tamil Nadu 600001');
  await expect(page.locator('form.checkout-layout')).toHaveAttribute('data-has-customer-name', 'true');
  expect(await page.locator('#name').inputValue()).toBe('Demo Shopper');
  const checkoutFields = await page.locator('form.checkout-layout').evaluate(form => Object.fromEntries(new FormData(form as HTMLFormElement).entries()));
  expect(checkoutFields.name).toBe('Demo Shopper');
  await page.getByRole('button', { name: 'Review your order' }).click();
  await expect(page.getByRole('heading', { name: 'Your order summary' })).toBeVisible();
  await expect(page.locator('.review-contact')).toContainText('12 Demo Street, Chennai, Tamil Nadu 600001');
  await page.getByRole('button', { name: 'Confirm order' }).click();
  await expect(page).toHaveURL(/\/order-confirmation\/\d+/);
  await expect(page.getByText('Payment', { exact: true })).toBeVisible();
  await expect(page.getByText(/Offline payment/)).toBeVisible();
});

test('student signs up and sees the subscription gate after the free preview', async ({ page }) => {
  const email = `student-${Date.now()}@example.test`;
  await page.goto('/class');
  await page.getByLabel('Your name').fill('Demo Student');
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel(/Password/).fill('silk-thread-class-9182');
  await page.getByRole('button', { name: 'Create my student account' }).click();
  await expect(page).toHaveURL(/\/class$/);
  await expect(page.getByText('Welcome, Demo Student')).toBeVisible();
  await expect(page.getByText('Full course is locked')).toBeVisible();
  await expect(page.getByText('Subscribe to unlock this lesson video.').first()).toBeVisible();
});

test('admin edits an order and adds, edits, and deletes products', async ({ page, request }) => {
  const productName = `E2E Product ${Date.now()}`;
  const created = await request.post('/api/orders', {
    headers: sameOrigin,
    data: {
      name: 'Admin Journey', phone: '9876543211', email: `admin-${Date.now()}@example.test`,
      address: '3 Studio Lane, Chennai Tamil Nadu 600002', items: [{ slug: 'temple-bloom-bridal-set', quantity: 1 }],
    },
  });
  expect(created.ok()).toBeTruthy();
  const order = await created.json();
  expect((await request.post(`/api/orders/${order.id}/demo-payment`, { headers: sameOrigin })).ok()).toBeTruthy();

  await page.goto('/admin/login');
  await page.locator('#admin-password').fill('JayaE2E!AdminAccess847263');
  await page.getByRole('button', { name: 'Open studio dashboard' }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await page.getByPlaceholder('Search customer, phone, email, order').fill('Admin Journey');
  const orderRow = page.getByRole('row', { name: /Admin Journey/ }).first();
  await orderRow.getByRole('combobox').selectOption('Confirmed');
  await expect(orderRow).toContainText('Confirmed');

  await page.getByRole('button', { name: 'Products' }).click();
  const addPanel = page.locator('details').filter({ hasText: 'Add a product' }).first();
  await addPanel.locator('summary').click();
  const form = addPanel.locator('form');
  await form.locator('[name="name"]').fill(productName);
  await form.locator('[name="slug"]').fill(`e2e-test-${Date.now()}`);
  await form.locator('[name="occasion"]').fill('Gifting');
  await form.locator('[name="color"]').fill('Blue');
  await form.locator('[name="material"]').fill('Silk thread');
  await form.locator('[name="price"]').fill('1999');
  await form.locator('[name="stock"]').fill('2');
  await form.locator('[name="description"]').fill('Temporary product used by the browser test.');
  await form.getByRole('button', { name: 'Save product' }).click();

  const added = page.locator('.admin-product-list details').filter({ hasText: productName }).first();
  await expect(added.locator('summary')).toContainText(productName);
  await added.locator('summary').click();
  await added.locator('[name="price"]').fill('2199');
  await added.getByRole('button', { name: 'Save product' }).click();
  await expect(added.locator('summary')).toContainText('₹2,199');

  const deleteButton = added.getByRole('button', { name: 'Delete product' });
  if (!(await deleteButton.isVisible())) await added.locator('summary').click();
  page.once('dialog', dialog => dialog.accept());
  await deleteButton.click();
  await expect(page.getByText(productName)).toHaveCount(0);
});

test('AI Jackpot responds with live catalog data and syncs admin settings', async ({ page, request }) => {
  const settingsRes = await request.get('/api/settings');
  expect(settingsRes.ok()).toBeTruthy();
  const settings = await settingsRes.json();
  expect(settings.aiEnabled).toBe(true);
  expect(settings.aiName).toContain('AI Jackpot');

  const chatRes = await request.post('/api/chat', {
    headers: sameOrigin,
    data: { question: 'Show me your hairpins and hair accessories', lang: 'en' },
  });
  expect(chatRes.ok()).toBeTruthy();
  const chat = await chatRes.json();
  expect(chat.answer).toContain('Lotus Hair Pins');

  await page.goto('/admin/login');
  await page.locator('#admin-password').fill('JayaE2E!AdminAccess847263');
  await page.getByRole('button', { name: 'Open studio dashboard' }).click();
  await expect(page).toHaveURL(/\/admin$/);

  await page.getByRole('button', { name: 'AI Jackpot' }).click();
  await expect(page.getByRole('heading', { name: 'AI Jackpot settings' })).toBeVisible();
  await expect(page.getByText('Recent customer questions')).toBeVisible();
});

test('admin opens Image Sequences studio, uploads and publishes sequence frames to frontend', async ({ page, request }) => {
  await page.goto('/admin/login');
  await page.locator('#admin-password').fill('JayaE2E!AdminAccess847263');
  await page.getByRole('button', { name: 'Open studio dashboard' }).click();
  await expect(page).toHaveURL(/\/admin$/);

  await page.getByRole('button', { name: 'Image Sequences' }).click();
  await expect(page.getByRole('heading', { name: 'Scroll-driven image sequences' })).toBeVisible();

  await page.getByRole('tab', { name: /Hair Pins Transformation/ }).click();
  await page.getByLabel('Frame 1 English label').fill('E2E Forged Gold Pin');
  await page.getByRole('button', { name: 'Save & publish sequence' }).click();
  await expect(page.getByText('Image sequence saved & published')).toBeVisible();

  const seqRes = await request.get('/api/sequences');
  expect(seqRes.ok()).toBeTruthy();
  const seqJson = await seqRes.json();
  expect(seqJson.hairpins.frames[0].label).toBe('E2E Forged Gold Pin');

  // Test multi-file sequence upload + Sharp WebP optimization + delete frame
  const initialCount = seqJson.hairpins.frames.length;
  await page.locator('#sequence-files').setInputFiles([
    'public/sequences/hairpin/hairpin_002.webp',
    'public/sequences/hairpin/hairpin_001.webp',
  ]);
  await expect(page.getByText(/Uploaded and optimized 2 frame/)).toBeVisible();
  await expect(page.locator('.sequence-frame-row')).toHaveCount(initialCount + 2);
  // Remove the 2 newly appended test frames and restore label cleanly
  await page.getByRole('button', { name: `Delete frame ${initialCount + 2}` }).click();
  await page.getByRole('button', { name: `Delete frame ${initialCount + 1}` }).click();
  await page.getByLabel('Frame 1 English label').fill('Forged Gold Pin');
  await page.getByRole('button', { name: 'Save & publish sequence' }).click();
  await expect(page.getByText('Image sequence saved & published')).toBeVisible();
});

test('UI refinements: clean header, centered mobile bottom nav, autoplay carousel, offers pill, and WhatsApp button', async ({ page, request }) => {
  const products = await (await request.get('/api/products')).json();
  const featured = products.filter((product: any) => product.featured).slice(0, 5);
  expect(featured.length).toBeGreaterThan(1);

  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  await page.waitForLoadState('networkidle');

  // 1. Top announcement bar removed completely & header anchored cleanly at top
  await expect(page.locator('.announcement-bar')).toHaveCount(0);
  const headerTop = await page.locator('.site-header').evaluate(el => el.getBoundingClientRect().top);
  expect(headerTop).toBe(0);

  // 2. Redesigned mobile bottom navigation: Home, Customize, Shop (center orb), Free Class, Chat
  const navTexts = await page.locator('.bottom-nav .bottom-nav-item span:last-child').allInnerTexts();
  expect(navTexts).toEqual(['Home', 'Customize', 'Shop', 'Free Class', 'Chat']);
  await expect(page.locator('.bottom-nav .bottom-nav-item').nth(2)).toHaveClass(/bottom-nav-center/);

  // 3. Offers pill is completely hidden when admin has not configured any active offer
  await expect(page.locator('[data-testid="floating-special-offers"]')).toHaveCount(0);

  // 4. WhatsApp button stays present bottom-left and opens setup hint gracefully if number unset
  const waWrap = page.locator('[data-testid="floating-whatsapp"]');
  await expect(waWrap).toBeVisible();

  // 5. Hero featured carousel auto-advances smoothly
  await expect(page.locator('.featured-stage-copy h1')).toHaveText(featured[0].name);
  await expect(page.locator('.featured-stage-copy h1')).toHaveText(featured[1].name, { timeout: 14_000 });

  // 6. Admin adds an active special offer -> expands & collapses cleanly above chatbot -> cleanup
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/admin/login');
  await page.locator('#admin-password').fill('JayaE2E!AdminAccess847263');
  await page.getByRole('button', { name: 'Open studio dashboard' }).click();
  await expect(page).toHaveURL(/\/admin$/);

  await page.getByRole('button', { name: 'Store content' }).click();
  await page.getByRole('button', { name: '+ Add Special Offer' }).click();
  await page.getByPlaceholder('Bridal Combo — Free Matching Hairpin').first().fill('E2E Festive Bridal Offer');
  await page.getByPlaceholder('BRIDAL10').first().fill('E2EJAYA');
  await page.getByRole('button', { name: 'Save shop details' }).click();
  await expect(page.getByText('Saved successfully')).toBeVisible();

  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  const offerPill = page.locator('.floating-offers-pill');
  await expect(offerPill).toBeVisible();
  await expect(offerPill).toContainText('Special Offers & Exclusive Bridal Deals');
  await offerPill.click();
  await expect(page.locator('.floating-offers-panel')).toContainText('E2E Festive Bridal Offer');
  await page.getByRole('button', { name: 'Collapse offers' }).click();
  await expect(offerPill).toBeVisible();

  // Clean up test offer so default hidden state is preserved
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/admin');
  await page.getByRole('button', { name: 'Store content' }).click();
  await page.getByRole('button', { name: 'Remove' }).first().click();
  await page.getByRole('button', { name: 'Save shop details' }).click();
  await expect(page.getByText('Saved successfully')).toBeVisible();
});
