import type { TPermission, TRole } from "@app/permissions";

export const PERMISSION_LABEL = {
	"user:create": "Create users",
	"user:read": "View users",
	"user:update": "Edit users and reset their passwords",
	"user:delete": "Delete users",
	"role:create": "Create roles",
	"role:read": "View roles and the permission catalog",
	"role:update": "Edit roles",
	"role:delete": "Delete roles",
	"activity:read": "View the activity log",
	"profile:read": "View profile",
	"profile:update": "Update profile",
	"job_search:read": "View job searches",
	"job_search:create": "Create job searches",
	"application:read": "View applications",
	"application:create": "Create applications",
	"application:update": "Update applications",
	"application:delete": "Delete applications",
	"credit:read": "View credits",
	"credit:adjust": "Adjust credits",
	"cv_template:read": "View CV templates",
	"cv_template:manage": "Manage CV templates",
} as const satisfies Record<TPermission, string>;

export const ROLE_LABEL = {
	superadmin: "Superadmin",
	admin: "Admin",
	member: "Member",
	viewer: "Viewer",
} as const satisfies Record<TRole, string>;

export const ROLE_DESCRIPTION = {
	superadmin: "Full access, including ownership bypass.",
	admin: "Full access, including user and role management.",
	member: "Can view, create and edit content.",
	viewer: "Read-only access.",
} as const satisfies Record<TRole, string>;

const isLabelledRole = (role: string): role is TRole =>
	Object.hasOwn(ROLE_LABEL, role);

export const roleLabel = (role: string): string =>
	isLabelledRole(role) ? ROLE_LABEL[role] : role;
