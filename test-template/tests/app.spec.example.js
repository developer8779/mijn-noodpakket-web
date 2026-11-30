// VOORBEELD: hernoem naar app.spec.js en pas routes, labels en selectors aan.
// Gebruik data-testid-attributen of toegankelijke rollen/namen in de applicatie.
const { test, expect } = require('@playwright/test');

test.describe('Voorbeeldtests - aanpassen aan de app', () => {
  test('hoofdnavigatie opent de verwachte schermen', async ({ page }) => {
    await page.goto('/');
    // Voorbeeld:
    // await page.getByRole('link', { name: 'Instellingen' }).click();
    // await expect(page.getByRole('heading', { name: 'Instellingen' })).toBeVisible();
    await expect(page.locator('body')).toBeVisible();
  });

  test('formulier valideert invoer en toont succes na opslaan', async ({ page }) => {
    await page.goto('/');
    // Vul de echte selectors en verwachte bevestiging in:
    // await page.getByLabel('Naam').fill('Testitem');
    // await page.getByRole('button', { name: 'Opslaan' }).click();
    // await expect(page.getByText('Testitem')).toBeVisible();
    // Wacht op de echte UI-/netwerkuitkomst; gebruik geen vaste sleep.
    await expect(page.locator('body')).toBeVisible();
  });

  test('gewijzigde gegevens blijven na herladen behouden', async ({ page }) => {
    await page.goto('/');
    // Maak/wijzig testdata, wacht op bevestiging en herlaad daarna:
    // await expect(page.getByText('Opgeslagen')).toBeVisible();
    // await page.reload();
    // await expect(page.getByText('Testitem')).toBeVisible();
    await expect(page.locator('body')).toBeVisible();
  });

  test('verwijderen werkt en vraagt zo nodig om bevestiging', async ({ page }) => {
    await page.goto('/');
    // page.once('dialog', dialog => dialog.accept());
    // await page.getByRole('button', { name: 'Verwijderen' }).click();
    // await expect(page.getByText('Testitem')).toHaveCount(0);
    await expect(page.locator('body')).toBeVisible();
  });
});
