import { expect, test } from "./fixtures";

test("Lana receives a stable route for each page type", async ({ page }) => {
	for (const [path, route] of [
		["/top?page=2", "/:topic"],
		["/post/8863", "/post/:id"],
		["/post/9224", "/post/:id"],
		["/user/pg?tab=comments", "/user/:name"],
		["/search", "/search"],
	] as const) {
		await page.goto(path);
		await expect(page.locator('head meta[name="lana-route"]')).toHaveAttribute(
			"content",
			route,
		);
	}
});
