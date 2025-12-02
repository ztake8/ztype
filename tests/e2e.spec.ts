import { test, expect } from '@playwright/test';

test('homepage has title and links', async ({ page }) => {
    await page.goto('/');

    // Expect a title "to contain" a substring.
    await expect(page).toHaveTitle(/Ztake-VaultX/);

    // Check for login link
    const loginLink = page.getByRole('link', { name: /Sign In/i });
    await expect(loginLink).toBeVisible();
});

test('login page loads', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByText('Sign In to VaultX')).toBeVisible();
    await expect(page.getByPlaceholder('admin@example.com')).toBeVisible();
});
