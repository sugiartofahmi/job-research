import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import { Guard } from "@app/components/guard/guard";
import { Button } from "@app/components/ui/button";
import { ROLE_MESSAGE } from "@app/messages";
import { PERMISSION } from "@app/permissions";
import { createFileRoute, Link } from "@tanstack/solid-router";
import { Plus } from "@lucide/solid";
import { checkRoutePermissions } from "#/libs/auth/route-guard.ts";
import { RoleList } from "#/routes/_authenticated/roles/_components/role-list.tsx";
import {
	roleListOptions,
	useRoleList,
} from "#/routes/_authenticated/roles/_hooks/use-roles.ts";
import { searchLenient } from "#/libs/table/search-lenient.ts";
import { roleListSearchSchema } from "#/routes/_authenticated/roles/_constants/role-filter.ts";
import { rolesFiltered } from "#/routes/_authenticated/roles/_utils/role-filter.ts";
import { ListPageSkeleton } from "#/routes/_components/list-page-skeleton.tsx";

const RolesPage: Component = (): JSX.Element => {
	const roles = useRoleList();
	const search = Route.useSearch();

	return (
		<div class="flex flex-col gap-6">
			<div class="flex items-center justify-between">
				<h1 class="text-xl font-semibold">{ROLE_MESSAGE.TITLE}</h1>
				<Guard permissions={[PERMISSION.ROLE_CREATE]}>
					<Button as={Link} to="/roles/create" size="sm">
						<Plus class="mr-1 size-4" />
						{ROLE_MESSAGE.NEW_ROLE}
					</Button>
				</Guard>
			</div>
			<RoleList roles={rolesFiltered(roles().items, search())} />
		</div>
	);
};

const RolesPending: Component = (): JSX.Element => (
	<ListPageSkeleton action pagination={false} columns={5} />
);

export const Route = createFileRoute("/_authenticated/roles/")({
	validateSearch: searchLenient(roleListSearchSchema),
	beforeLoad: checkRoutePermissions({ permissions: [PERMISSION.ROLE_READ] }),
	loader: ({ context }) =>
		context.queryClient.ensureQueryData(roleListOptions()),
	component: RolesPage,
	pendingComponent: RolesPending,
});
