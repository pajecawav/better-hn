import { test, expect } from "./fixtures";

test.describe("User page", () => {
	test("opens user pg page correctly", async ({ page }) => {
		await page.goto("/user/pg");

		await expect(page.getByTestId("user")).toBeVisible();
		await expect(page.getByTestId("user-name")).toBeVisible();
		await expect(page.getByTestId("user-name")).toHaveText("pg");
	});

	test("switches between profile, submissions and comments", async ({ page }) => {
		await page.goto("/user/pg");
		const navigation = page.getByRole("navigation", { name: "User profile", exact: true });
		await expect(
			navigation.getByRole("link", { name: "profile", exact: true }),
		).toHaveAttribute("aria-current", "page");

		await navigation.getByRole("link", { name: "submissions", exact: true }).click();
		await expect(page.getByTestId("feed-item")).toHaveCount(30);
		await expect(navigation.getByRole("link", { name: "submissions" })).toHaveAttribute(
			"aria-current",
			"page",
		);

		await navigation.getByRole("link", { name: "comments", exact: true }).click();
		await expect(page.getByTestId("user-comment")).toHaveCount(1);
		await expect(page.getByTestId("user-comment")).toContainText("Dropbox");
		await expect(navigation.getByRole("link", { name: "comments" })).toHaveAttribute(
			"aria-current",
			"page",
		);

		await navigation.getByRole("link", { name: "profile", exact: true }).click();
		await expect(page.locator(".about")).toHaveText("Bug fixer.");
	});

	test("paginates submissions and shows an empty comments page", async ({ page }) => {
		await page.goto("/user/pg?tab=submissions");
		await expect(page.getByTestId("feed-item").first()).toContainText("Small web tools 1");
		await page.getByRole("link", { name: "More...", exact: true }).click();
		await expect(page).toHaveURL("/user/pg?tab=submissions&page=2");
		await expect(page.getByTestId("feed-item").first()).toContainText("Small web tools 31");
		await expect(page.getByRole("link", { name: "More...", exact: true })).toHaveCount(0);

		await page.goto("/user/pg?tab=comments");
		await page.getByRole("link", { name: "More...", exact: true }).click();
		await expect(page.getByText("No comments on this page.", { exact: true })).toBeVisible();
		await expect(page.getByRole("link", { name: "Previous", exact: true })).toBeVisible();
	});
});
