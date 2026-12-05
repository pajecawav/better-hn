import { defineConfig } from "@playwright/test";
import { API_URL, APP_URL } from "./e2e/support/data";

export default defineConfig({
	testDir: "./e2e",
	fullyParallel: true,
	forbidOnly: !!process.env.CI,
	retries: process.env.CI ? 2 : 0,
	workers: process.env.CI ? 1 : undefined,
	reporter: [
		[process.env.CI ? "github" : "list"],
		["html", { outputFolder: "playwright-report" }],
	],
	use: {
		baseURL: APP_URL,
		serviceWorkers: "block",
		trace: "on-first-retry",
		screenshot: "only-on-failure",
	},
	webServer: [
		{
			command: "node e2e/support/api-server.ts",
			url: `${API_URL}/__health`,
			reuseExistingServer: false,
		},
		{
			// NB: run vite directly, bypassing the pnpm wrapper — pnpm 12.6.0 broke
			// signal forwarding for non-interactive runs (pnpm#7374), leaving
			// Playwright unable to kill the webServer on teardown, hanging CI.
			command: "node node_modules/vite/bin/vite.js preview --port 3100",
			url: APP_URL,
			env: { BHN_API_URL: API_URL },
			reuseExistingServer: false,
		},
	],
});
