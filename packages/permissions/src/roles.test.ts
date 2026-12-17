import { describe, expect, it } from "vitest";
import { canAll, canAny } from "./can.ts";
import { PERMISSION } from "./permissions.ts";
import { permissionsForRole, ROLE } from "./roles.ts";

describe("permissionsForRole", () => {
	it("grants every permission to superadmin", (): void => {
		const granted = permissionsForRole(ROLE.SUPERADMIN);
		expect(
			canAll(granted, [
				PERMISSION.USER_DELETE,
				PERMISSION.ROLE_UPDATE,
				PERMISSION.ACTIVITY_READ,
			]),
		).toBe(true);
	});

	it("grants every permission to admin", (): void => {
		const granted = permissionsForRole(ROLE.ADMIN);
		expect(
			canAll(granted, [
				PERMISSION.USER_DELETE,
				PERMISSION.ROLE_UPDATE,
				PERMISSION.ACTIVITY_READ,
			]),
		).toBe(true);
	});

	it("grants no default admin permissions to viewer", (): void => {
		const granted = permissionsForRole(ROLE.VIEWER);
		expect(
			canAny(granted, [
				PERMISSION.USER_CREATE,
				PERMISSION.USER_UPDATE,
				PERMISSION.USER_DELETE,
			]),
		).toBe(false);
	});

	it("grants no default admin permissions to member", (): void => {
		const granted = permissionsForRole(ROLE.MEMBER);
		expect(canAny(granted, [PERMISSION.USER_READ, PERMISSION.ROLE_READ])).toBe(
			false,
		);
	});
});
