import { webPathOf } from "@app/contract";
import { NAV_MESSAGE, USER_MESSAGE } from "@app/messages";
import { expect, type Page, test } from "@playwright/test";
import { SEED_CREDENTIALS } from "../support/credentials.ts";
import { chooseRowAction } from "../support/row-menu.ts";
import { signIn } from "../support/sign-in.ts";
import { rowWithCell } from "../support/table.ts";

const USER_SESSIONS_REQUEST = "**/rpc/user/sessions**";

test.describe.configure({ mode: "serial" });

test.describe("users screens at their edges", () => {
	let page: Page;

	test.beforeAll(async ({ browser }): Promise<void> => {
		page = await browser.newPage();
		await signIn(page, SEED_CREDENTIALS.admin);
	});

	test.afterAll(async (): Promise<void> => {
		await page.close();
	});

	test("a link with an invalid filter shows the list without that filter", async (): Promise<void> => {
		await page.goto(webPathOf("/users?status=nonsense&search=admin"));

		await expect(
			page.getByRole("heading", { name: NAV_MESSAGE.USERS }),
		).toBeVisible();
		await expect(rowWithCell(page, SEED_CREDENTIALS.admin.email)).toBeVisible();
		await expect(page).not.toHaveURL(/status=/);
		await expect(page).toHaveURL(/search=admin/);
	});

	test("says when the sessions of a user could not be loaded", async (): Promise<void> => {
		await page.route(USER_SESSIONS_REQUEST, (route) => route.abort());
		await page.goto(webPathOf("/users?search=viewer"));
		await chooseRowAction(
			page,
			rowWithCell(page, SEED_CREDENTIALS.viewer.email),
			USER_MESSAGE.ACTION_EDIT,
		);

		await expect(
			page.getByText(USER_MESSAGE.SESSIONS_LOAD_FAILED),
		).toBeVisible();
		await expect(page.getByText(USER_MESSAGE.SESSIONS_EMPTY)).toHaveCount(0);
		await page.unroute(USER_SESSIONS_REQUEST);
	});
});
