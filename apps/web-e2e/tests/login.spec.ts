import { webPathOf } from "@app/contract";
import { AUTH_MESSAGE, DASHBOARD_MESSAGE, NAV_MESSAGE } from "@app/messages";
import { expect, test } from "@playwright/test";

test("signs in and lands on the dashboard", async ({ page }): Promise<void> => {
	await page.goto(webPathOf("/login"));

	await page
		.getByLabel(AUTH_MESSAGE.FIELD_EMAIL)
		.pressSequentially("admin@test.app");
	await page
		.getByLabel(AUTH_MESSAGE.FIELD_PASSWORD)
		.pressSequentially("Password123");
	await page.getByRole("button", { name: AUTH_MESSAGE.LOGIN_ACTION }).click();

	await expect(page).toHaveURL(/\/dashboard/);
	await expect(
		page.getByRole("heading", { name: DASHBOARD_MESSAGE.TITLE }),
	).toBeVisible();
});

test("signs in with the Enter key in the password field", async ({
	page,
}): Promise<void> => {
	await page.goto(webPathOf("/login"));

	await page
		.getByLabel(AUTH_MESSAGE.FIELD_EMAIL)
		.pressSequentially("admin@test.app");
	const password = page.getByLabel(AUTH_MESSAGE.FIELD_PASSWORD);
	await password.pressSequentially("Password123");
	await password.press("Enter");

	await expect(page).toHaveURL(/\/dashboard/);
});

test("returns to the page that asked for sign-in", async ({
	page,
}): Promise<void> => {
	await page.goto(webPathOf("/users?page=2"));
	await expect(page).toHaveURL(/\/login\?redirect=/);

	await page
		.getByLabel(AUTH_MESSAGE.FIELD_EMAIL)
		.pressSequentially("admin@test.app");
	await page
		.getByLabel(AUTH_MESSAGE.FIELD_PASSWORD)
		.pressSequentially("Password123");
	await page.getByRole("button", { name: AUTH_MESSAGE.LOGIN_ACTION }).click();

	await expect(page).toHaveURL(/\/users\?page=2(&|$)/);
	await expect(
		page.getByRole("heading", { name: NAV_MESSAGE.USERS }),
	).toBeVisible();
});
