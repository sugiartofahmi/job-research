import { webPathOf } from "@app/contract";
import { DASHBOARD_MESSAGE, ERROR_MESSAGE } from "@app/messages";
import { expect, type Page, test } from "@playwright/test";
import { SEED_CREDENTIALS } from "../support/credentials.ts";
import { signIn } from "../support/sign-in.ts";

const SESSION_REQUEST = "**/rpc/me/get";

test.describe.configure({ mode: "serial" });

test.describe("error screens", () => {
	let page: Page;

	test.beforeAll(async ({ browser }): Promise<void> => {
		page = await browser.newPage();
		await signIn(page, SEED_CREDENTIALS.viewer);
	});

	test.afterAll(async (): Promise<void> => {
		await page.close();
	});

	test("shows the not found screen for a route that does not exist", async (): Promise<void> => {
		await page.goto(webPathOf("/nowhere-at-all"));

		await expect(
			page.getByRole("heading", { name: ERROR_MESSAGE.NOT_FOUND_TITLE }),
		).toBeVisible();
		await expect(
			page.getByRole("link", { name: ERROR_MESSAGE.GO_HOME }),
		).toBeVisible();
	});

	test("shows the forbidden screen on an admin page and keeps the address", async (): Promise<void> => {
		await page.goto(webPathOf("/roles"));

		await expect(
			page.getByRole("heading", { name: ERROR_MESSAGE.FORBIDDEN_TITLE }),
		).toBeVisible();
		await expect(page).toHaveURL(/\/roles/);
	});

	test("recovers with the retry button after the server was unreachable", async (): Promise<void> => {
		await page.route(SESSION_REQUEST, (route) => route.abort());
		await page.goto(webPathOf("/dashboard"));
		const unreachable = page.getByRole("heading", {
			name: ERROR_MESSAGE.SERVER_UNREACHABLE_TITLE,
		});
		const retry = page.getByRole("button", { name: ERROR_MESSAGE.RETRY });
		await expect(unreachable).toBeVisible();

		await retry.click();
		await expect(retry).toBeEnabled();
		await expect(unreachable).toBeVisible();

		await page.unroute(SESSION_REQUEST);
		await retry.click();
		await expect(
			page.getByRole("heading", { name: DASHBOARD_MESSAGE.TITLE }),
		).toBeVisible();
	});

	test("takes the viewer back home from the not found screen", async (): Promise<void> => {
		await page.goto(webPathOf("/nowhere-at-all"));
		await page.getByRole("link", { name: ERROR_MESSAGE.GO_HOME }).click();

		await expect(page).toHaveURL(/\/dashboard/);
	});
});
