import { DASHBOARD_MESSAGE } from "@app/messages";
import { Shield, Users } from "@lucide/solid";
import { A } from "@mobily/ts-belt";
import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import { StatCard } from "#/routes/_authenticated/dashboard/_components/stat-card.tsx";
import { useDashboardUsers } from "#/routes/_authenticated/dashboard/_hooks/use-dashboard.ts";
import { useRoleList } from "#/routes/_authenticated/roles/_hooks/use-roles.ts";

export const UserStat: Component = (): JSX.Element => {
	const users = useDashboardUsers();

	return (
		<StatCard
			title={DASHBOARD_MESSAGE.TOTAL_USERS}
			value={users().total}
			icon={Users}
			to="/users"
		/>
	);
};

export const RoleStat: Component = (): JSX.Element => {
	const roles = useRoleList();

	return (
		<StatCard
			title={DASHBOARD_MESSAGE.TOTAL_ROLES}
			value={A.length(roles().items)}
			icon={Shield}
			to="/roles"
		/>
	);
};
