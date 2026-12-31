import { test as base, expect } from "@playwright/test";
import { API_URL, APP_URL, NOW, searchResponse } from "./support/data";

export { expect };

export const test = base.extend<{ apiGuard: void }>({
	context: async ({ context }, use) => {
		const unhandled: string[] = [];
		await context.route("**/*", async route => {
			const url = new URL(route.request().url());
			if (url.origin === APP_URL) {
				return route.continue();
			}
			if (url.href === "https://lana.pajecawav.dev/t.js") {
				return route.fulfill({
					contentType: "application/javascript",
					headers: { "Access-Control-Allow-Origin": "*" },
					body: "",
				});
			}
			if (url.origin === "https://hn.algolia.com") {
				try {
					return await route.fulfill({ json: searchResponse(url) });
				} catch (error) {
					unhandled.push(String(error));
				}
			} else {
				unhandled.push(`Unmocked browser request: ${url.href}`);
			}
			await route.abort();
		});
		await use(context);
		expect(unhandled, "No unexpected external browser requests").toEqual([]);
	},
	page: async ({ page }, use) => {
		await page.clock.setFixedTime(NOW);
		await use(page);
	},
	apiGuard: [
		async ({ request }, use) => {
			await use();
			const response = await request.get(`${API_URL}/__unhandled`);
			expect(await response.json(), "No unexpected server API requests").toEqual([]);
		},
		{ auto: true },
	],
});
