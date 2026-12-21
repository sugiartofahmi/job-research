import { A, D } from "@mobily/ts-belt";
import {
	ALL_PERMISSIONS,
	PERMISSION,
	type TPermission,
} from "./permissions.ts";

export const ROLE = {
	SUPERADMIN: "superadmin",
	ADMIN: "admin",
	MEMBER: "member",
	VIEWER: "viewer",
} as const;

export type TRole = (typeof ROLE)[keyof typeof ROLE];

export const isRole = (value: string): value is TRole =>
	A.some(D.values(ROLE), (role) => role === value);

export const ROLE_PERMISSIONS: Record<TRole, readonly TPermission[]> = {
	[ROLE.SUPERADMIN]: ALL_PERMISSIONS,
	[ROLE.ADMIN]: ALL_PERMISSIONS,
	[ROLE.MEMBER]: [
		PERMISSION.PROFILE_READ,
		PERMISSION.PROFILE_UPDATE,
		PERMISSION.JOB_SEARCH_READ,
		PERMISSION.JOB_SEARCH_CREATE,
		PERMISSION.APPLICATION_READ,
		PERMISSION.APPLICATION_CREATE,
		PERMISSION.APPLICATION_UPDATE,
		PERMISSION.APPLICATION_DELETE,
		PERMISSION.CREDIT_READ,
		PERMISSION.CV_TEMPLATE_READ,
	],
	[ROLE.VIEWER]: [
		PERMISSION.PROFILE_READ,
		PERMISSION.JOB_SEARCH_READ,
		PERMISSION.APPLICATION_READ,
		PERMISSION.CREDIT_READ,
		PERMISSION.CV_TEMPLATE_READ,
	],
};

export const permissionsForRole = (role: TRole): readonly TPermission[] =>
	D.get(ROLE_PERMISSIONS, role) ?? [];
