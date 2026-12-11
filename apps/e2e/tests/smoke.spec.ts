import { expect, test } from "@playwright/test";

test("sign up, build a Form, preview it, publish it, and see a Submission", async ({ page, browser }) => {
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
			(r.request().postData() ?? "").includes('"required":true')
	);
	await block.getByRole("switch").click();
	await saved;

	// Reload: it persists
	await page.reload();
	await expect(page.locator('[data-field-type="shortAnswer"]')).toHaveCount(1);
	await expect(page.locator('[data-field-type="shortAnswer"] [data-field-label]')).toHaveText(/Your name/);

	// Preview: submitting with the required Field empty shows an error
	await page.getByRole("link", { name: "Preview" }).click();
	await page.waitForURL(`${editorUrl}/preview`);
	await page.locator("[data-preview-submit]").click();
	await expect(page.locator("[data-field-error]")).toHaveText("This field is required");
	// Publish from the Editor
	await page.goto(editorUrl);
	await page.getByRole("button", { name: "Publish", exact: true }).click();
	await expect(page.getByRole("button", { name: "Unpublish" })).toBeVisible();

	// A logged-out visitor fills in the Public link and sees the thank-you screen
	const publicUrl = new URL(`/f/${editorUrl.split("/").pop()!.slice(0, 8)}`, editorUrl).toString();
	const visitor = await browser.newContext();
	const publicPage = await visitor.newPage();
	await publicPage.goto(publicUrl);
	await publicPage.locator("input[type=text]").first().fill("Ada Lovelace");
	await publicPage.getByRole("button", { name: "Submit" }).click();
	await expect(publicPage.getByText("Thanks! Your response was submitted.")).toBeVisible();
	await visitor.close();

	// Back as the owner, the answer is a row in Submissions
	await page.goto(`${editorUrl}/submissions`);
	await expect(page.locator("[data-submissions-heading]")).toHaveText("1 submission");
	await expect(page.getByRole("columnheader", { name: "Your name" })).toBeVisible();
	await expect(page.locator("[data-submission-row]")).toHaveCount(1);
	await expect(page.locator("[data-submission-row]")).toContainText("Ada Lovelace");

	// The dashboard shows the count
	await page.goto("/");
	await expect(page.locator("[data-submission-count]")).toHaveText("1 submission");
});
