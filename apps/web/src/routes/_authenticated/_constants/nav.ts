import { NAV_MESSAGE } from "@app/messages";
import { A } from "@mobily/ts-belt";
import { PERMISSION, type TPermission } from "@app/permissions";
import type { LinkProps } from "@tanstack/solid-router";
import {
	Activity,
	Briefcase,
	Coins,
	FileText,
	KeyRound,
	LayoutDashboard,
	LayoutTemplate,
	type LucideIcon,
	Search,
	Shield,
	Users,
} from "@lucide/solid";

export const NAV_ACTIVE_LAYOUT_ID = "nav-active-indicator";
export const NAV_HOVER_LAYOUT_ID = "nav-hover-indicator";

export const ROUTER_STATUS = {
	PENDING: "pending",
	IDLE: "idle",
} as const;

export type TNavItem = {
	to: LinkProps["to"];
	label: string;
	permissions: readonly TPermission[];
	icon: LucideIcon;
};

export type TNavGroup = {
	label: string;
	items: readonly TNavItem[];
};

const WORKSPACE_ITEMS: readonly TNavItem[] = [
	{
		to: "/dashboard",
		label: NAV_MESSAGE.DASHBOARD,
		permissions: [],
		icon: LayoutDashboard,
	},
	{
		to: "/job-search",
		label: NAV_MESSAGE.JOB_SEARCH,
		permissions: [PERMISSION.JOB_SEARCH_READ],
		icon: Search,
	},
	{
		to: "/applications",
		label: NAV_MESSAGE.APPLICATIONS,
		permissions: [PERMISSION.APPLICATION_READ],
		icon: Briefcase,
	},
	{
		to: "/profile",
		label: NAV_MESSAGE.PROFILE,
		permissions: [PERMISSION.PROFILE_READ],
		icon: FileText,
	},
	{
		to: "/credits",
		label: NAV_MESSAGE.CREDITS,
		permissions: [PERMISSION.CREDIT_READ],
		icon: Coins,
	},
];

const ADMINISTRATION_ITEMS: readonly TNavItem[] = [
	{
		to: "/users",
		label: NAV_MESSAGE.USERS,
		permissions: [PERMISSION.USER_READ, PERMISSION.ROLE_READ],
		icon: Users,
	},
	{
		to: "/roles",
		label: NAV_MESSAGE.ROLES,
		permissions: [PERMISSION.ROLE_READ],
		icon: Shield,
	},
	{
		to: "/permissions",
		label: NAV_MESSAGE.PERMISSIONS,
		permissions: [PERMISSION.ROLE_READ],
		icon: KeyRound,
	},
	{
		to: "/activity",
		label: NAV_MESSAGE.ACTIVITY,
		permissions: [PERMISSION.ACTIVITY_READ],
		icon: Activity,
	},
	{
		to: "/cv-templates",
		label: NAV_MESSAGE.CV_TEMPLATES,
		permissions: [PERMISSION.CV_TEMPLATE_MANAGE],
		icon: LayoutTemplate,
	},
];

export const NAV_GROUPS: readonly TNavGroup[] = [
	{ label: NAV_MESSAGE.GROUP_WORKSPACE, items: WORKSPACE_ITEMS },
	{ label: NAV_MESSAGE.GROUP_ADMINISTRATION, items: ADMINISTRATION_ITEMS },
];

export const NAV_ITEMS: readonly TNavItem[] = A.flat(
	A.map(NAV_GROUPS, (group): readonly TNavItem[] => group.items),
);
