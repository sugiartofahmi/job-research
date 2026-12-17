import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import { Guard } from "@app/components/guard/guard";
import { checkRoutePermissions } from "#/libs/auth/route-guard.ts";
import { Button } from "@app/components/ui/button";
import { USER_MESSAGE } from "@app/messages";
import { PERMISSION } from "@app/permissions";
import { userListSearchSchema } from "@app/schemas";
import { createFileRoute, Link } from "@tanstack/solid-router";
import { Plus, Send } from "@lucide/solid";
import { withInstantRange } from "#/libs/table/day-range.ts";
import { searchLenient } from "#/libs/table/search-lenient.ts";
import { roleListOptions } from "#/routes/_authenticated/roles/_hooks/use-roles.ts";
import { UserTable } from "#/routes/_authenticated/users/_components/user-table.tsx";
import { useRoleOptions } from "#/routes/_authenticated/users/_hooks/use-role-options.ts";
import {
	userListOptions,
	useUserList,
	useUserListChange,
} from "#/routes/_authenticated/users/_hooks/use-users.ts";
import { ListPageSkeleton } from "#/routes/_components/list-page-skeleton.tsx";

const userSearchValidate = searchLenient(userListSearchSchema);

const UsersPage: Component = (): JSX.Element => {
	const list = useUserList();
	const search = Route.useSearch();
	const onChange = useUserListChange();
	const roleOptions = useRoleOptions();

	return (
		<div class="flex flex-col gap-6">
			<div class="flex items-center justify-between">
				<h1 class="text-xl font-semibold">{USER_MESSAGE.TITLE}</h1>
				<Guard permissions={[PERMISSION.USER_CREATE]}>
					<div class="flex items-center gap-2">
						<Button as={Link} to="/users/invite" size="sm" variant="outline">
							<Send class="mr-1 size-4" />
							{USER_MESSAGE.INVITE_USER}
						</Button>
						<Button as={Link} to="/users/create" size="sm">
							<Plus class="mr-1 size-4" />
							{USER_MESSAGE.NEW_USER}
						</Button>
					</div>
				</Guard>
			</div>
			<UserTable
				list={list()}
				roleOptions={roleOptions()}
				sortBy={search().sortBy}
				sortDir={search().sortDir}
				onChange={onChange}
			/>
		</div>
	);
};

const UsersPending: Component = (): JSX.Element => <ListPageSkeleton action />;

export const Route = createFileRoute("/_authenticated/users/")({
	validateSearch: userSearchValidate,
	beforeLoad: checkRoutePermissions({
		permissions: [PERMISSION.USER_READ, PERMISSION.ROLE_READ],
	}),
	loaderDeps: ({ search }) => ({ search }),
	loader: ({ context, deps }) =>
		Promise.all([
			context.queryClient.ensureQueryData(
				userListOptions(withInstantRange(deps.search)),
			),
			context.queryClient.ensureQueryData(roleListOptions()),
		]),
	component: UsersPage,
	pendingComponent: UsersPending,
});
