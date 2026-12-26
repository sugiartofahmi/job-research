import { describe, expect, it } from "vitest";
import { canAll, canAny } from "./can.ts";
import { PERMISSION } from "./permissions.ts";
import { permissionsForRole, ROLE } from "./roles.ts";

describe("permissionsForRole", () => {
	it("grants every permission to admin", (): void => {
		const granted = permissionsForRole(ROLE.ADMIN);
		expect(
			canAll(granted, [
				PERMISSION.USER_DELETE,
				PERMISSION.ROLE_UPDATE,
				PERMISSION.ACTIVITY_READ,
				PERMISSION.CV_TEMPLATE_READ,
				PERMISSION.CV_TEMPLATE_MANAGE,
			]),
		).toBe(true);
	});

	it("grants standard workspace permissions and no admin or template permissions to user", (): void => {
		const granted = permissionsForRole(ROLE.USER);
		expect(
			canAll(granted, [
				PERMISSION.PROFILE_READ,
				PERMISSION.PROFILE_UPDATE,
				PERMISSION.JOB_SEARCH_READ,
				PERMISSION.JOB_SEARCH_CREATE,
				PERMISSION.APPLICATION_READ,
				PERMISSION.APPLICATION_CREATE,
				PERMISSION.APPLICATION_UPDATE,
				PERMISSION.APPLICATION_DELETE,
				PERMISSION.CREDIT_READ,
			]),
		).toBe(true);
		expect(
			canAny(granted, [
				PERMISSION.USER_READ,
				PERMISSION.USER_CREATE,
				PERMISSION.USER_UPDATE,
				PERMISSION.USER_DELETE,
				PERMISSION.ROLE_READ,
				PERMISSION.CV_TEMPLATE_READ,
				PERMISSION.CV_TEMPLATE_MANAGE,
			]),
		).toBe(false);
	});
});
