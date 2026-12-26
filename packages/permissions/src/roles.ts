import { A, D } from "@mobily/ts-belt";
import {
	ALL_PERMISSIONS,
	PERMISSION,
	type TPermission,
} from "./permissions.ts";

export const ROLE = {
	ADMIN: "admin",
	USER: "user",
} as const;

export type TRole = (typeof ROLE)[keyof typeof ROLE];

export const isRole = (value: string): value is TRole =>
	A.some(D.values(ROLE), (role) => role === value);

export const ROLE_PERMISSIONS: Record<TRole, readonly TPermission[]> = {
	[ROLE.ADMIN]: ALL_PERMISSIONS,
	[ROLE.USER]: [
		PERMISSION.PROFILE_READ,
		PERMISSION.PROFILE_UPDATE,
		PERMISSION.JOB_SEARCH_READ,
		PERMISSION.JOB_SEARCH_CREATE,
		PERMISSION.APPLICATION_READ,
		PERMISSION.APPLICATION_CREATE,
		PERMISSION.APPLICATION_UPDATE,
		PERMISSION.APPLICATION_DELETE,
		PERMISSION.CREDIT_READ,
	],
};

export const permissionsForRole = (role: TRole): readonly TPermission[] =>
	D.get(ROLE_PERMISSIONS, role) ?? [];
