import { expect, test } from "@playwright/test";

test("sign up, build a Form, persist it, and see a required error in Preview", async ({ page }) => {
  const email = `smoke-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;

  // Sign up
  await page.goto("/sign-up");
  await page.getByLabel("Name").fill("Smoke Test");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("smoke-password-1234");
  await page.getByRole("button", { name: "Sign up", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Your forms" })).toBeVisible();

  // Create a Form
  await page.getByRole("button", { name: "Create form" }).click();
  await page.waitForURL(/\/forms\/[0-9a-f-]{36}$/);
  const editorUrl = page.url();

  // Add a required Short answer Field block through the slash menu
  const editor = page.locator(".ProseMirror[contenteditable=true]").first();
  await editor.click();
  await page.keyboard.type("/");
  await page.waitForTimeout(1000); // the menu does not open if the query is typed in one go
  await page.keyboard.type("Short answer");
  await page.keyboard.press("Enter");
  await page.keyboard.type("Your name");

  const block = page.locator('[data-field-type="shortAnswer"]');
  await expect(block).toHaveCount(1);
  await block.hover();
  // Autosave is debounced: wait for the save that carries the required flag, not just any "Saved".
  const saved = page.waitForResponse(
    (r) =>
      r.url().includes("forms.update") &&
      r.ok() &&
      (r.request().postData() ?? "").includes('"required":true'),
  );
  await block.getByRole("switch").click();
  await saved;

  // Reload: it persists
  await page.reload();
  await expect(page.locator('[data-field-type="shortAnswer"]')).toHaveCount(1);
  await expect(page.locator('[data-field-type="shortAnswer"] [data-field-label]')).toHaveText(
    /Your name/,
  );

  // Preview: submitting with the required Field empty shows an error
  await page.getByRole("link", { name: "Preview" }).click();
  await page.waitForURL(`${editorUrl}/preview`);
  await page.locator("[data-preview-submit]").click();
  await expect(page.locator("[data-field-error]")).toHaveText("This field is required");
});
