import { PERMISSION_LABEL, ROLE_LABEL } from "@app/messages";
import type { TPermission, TRole } from "@app/permissions";

export const ROLE_KEY = {
	ADMIN: "admin",
	USER: "user",
} as const satisfies Record<string, TRole>;

export { ROLE_LABEL, PERMISSION_LABEL };

export const FIXED_ROLE_KEYS: readonly TRole[] = [
	ROLE_KEY.ADMIN,
	ROLE_KEY.USER,
];

export const PERMISSION_KEY = {
	USER_READ: "user:read",
	ACTIVITY_READ: "activity:read",
	ROLE_READ: "role:read",
} as const satisfies Record<string, TPermission>;
