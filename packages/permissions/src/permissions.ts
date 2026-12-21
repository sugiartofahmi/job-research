import { A, D } from "@mobily/ts-belt";

export const PERMISSION = {
	USER_CREATE: "user:create",
	USER_READ: "user:read",
	USER_UPDATE: "user:update",
	USER_DELETE: "user:delete",
	ROLE_CREATE: "role:create",
	ROLE_READ: "role:read",
	ROLE_UPDATE: "role:update",
	ROLE_DELETE: "role:delete",
	ACTIVITY_READ: "activity:read",
	PROFILE_READ: "profile:read",
	PROFILE_UPDATE: "profile:update",
	JOB_SEARCH_READ: "job_search:read",
	JOB_SEARCH_CREATE: "job_search:create",
	APPLICATION_READ: "application:read",
	APPLICATION_CREATE: "application:create",
	APPLICATION_UPDATE: "application:update",
	APPLICATION_DELETE: "application:delete",
	CREDIT_READ: "credit:read",
	CREDIT_ADJUST: "credit:adjust",
	CV_TEMPLATE_READ: "cv_template:read",
	CV_TEMPLATE_MANAGE: "cv_template:manage",
} as const;

export type TPermission = (typeof PERMISSION)[keyof typeof PERMISSION];

export const ALL_PERMISSIONS: readonly TPermission[] = D.values(PERMISSION);

export const isPermission = (value: string): value is TPermission =>
	A.some(ALL_PERMISSIONS, (permission) => permission === value);
