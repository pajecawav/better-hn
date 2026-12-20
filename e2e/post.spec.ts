import { test, expect } from "./fixtures";

test.describe("Post page", () => {
	test("opens post 8863 correctly", async ({ page }) => {
		await page.goto("/post/8863");

		await expect(page.getByTestId("post")).toBeVisible();
		await expect(page.getByTestId("post-title")).toBeVisible();

		const comments = page.getByTestId("comment");
		await expect(comments.first()).toBeVisible();
	});

	test("opens a comment permalink with replies and a parent link", async ({ page }) => {
		const response = await page.goto("/post/9224");
		expect(response?.status()).toBe(200);
		await expect(page).toHaveTitle(/Comment by BrandonM on .*Dropbox/);
		await expect(page.getByTestId("post")).toHaveCount(0);
		const info = page.getByTestId("comment-body").first().locator(".info");
		await expect(info).toContainText("on: My YC app: Dropbox");
		await expect(info.getByRole("link", { name: /Dropbox/ })).toHaveAttribute(
			"href",
			"/post/8863",
		);
		await expect(page.locator("#comment-9224")).toContainText("I have a few qualms");
		await expect(page.locator("#comment-9272")).toBeVisible();
		await expect(page.getByRole("link", { name: "context" })).toHaveAttribute(
			"href",
			"/post/8863#comment-9224",
		);
		await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(0);
	});

	test("distinguishes the parent comment from the full discussion", async ({ page }) => {
		await page.goto("/post/9272");
		await expect(page.getByRole("link", { name: /Dropbox/ })).toHaveAttribute(
			"href",
			"/post/8863",
		);
		await expect(page.getByRole("link", { name: "parent" })).toHaveAttribute(
			"href",
			"/post/9224",
		);
		await page.getByRole("link", { name: "context" }).click();
		await expect(page).toHaveURL(/\/post\/8863#comment-9272$/);
		await expect(page.locator("#comment-9272")).toBeVisible();
	});

	test("keeps the comment readable without story metadata", async ({ page }) => {
		await page.goto("/post/11003");
		await expect(page.locator("#comment-11003")).toBeVisible();
		await expect(page.getByRole("link", { name: "parent" })).toHaveAttribute(
			"href",
			"/post/8863",
		);
		await expect(page.getByRole("link", { name: "context" })).toHaveCount(0);
	});

	test("collapses and expands comment", async ({ page }) => {
		await page.goto("/post/8863");

		const comment = page.getByTestId("comment").first();
		const toggle = comment.getByTestId("comment-toggle").first();

		// Initially not folded
		await expect(comment).not.toHaveAttribute("data-folded", "true");

		// Click to fold
		await toggle.click();
		await expect(comment).toHaveAttribute("data-folded", "true");

		// Click to unfold
		await toggle.click();
		await expect(comment).not.toHaveAttribute("data-folded", "true");
	});

	test("scrolls to comment via deeplink", async ({ page }) => {
		await page.goto("/post/8863#comment-11003");

		const comment = page.locator("#comment-11003");
		await expect(comment).toBeVisible();

		await expect
			.poll(async () => (await comment.boundingBox())?.y, {
				message: "comment is scrolled into view",
			})
			.toBeLessThan(100);
	});
});
