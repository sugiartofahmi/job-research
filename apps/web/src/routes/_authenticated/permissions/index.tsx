import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import { checkRoutePermissions } from "#/libs/auth/route-guard.ts";
import { PERMISSION_MESSAGE } from "@app/messages";
import { PERMISSION } from "@app/permissions";
import { createFileRoute } from "@tanstack/solid-router";
import { PageTitle } from "#/routes/_authenticated/_components/page-title.tsx";
import { PermissionMatrix } from "#/routes/_authenticated/permissions/_components/permission-matrix.tsx";
import { roleListOptions } from "#/routes/_authenticated/roles/_hooks/use-roles.ts";
import { ListPageSkeleton } from "#/routes/_components/list-page-skeleton.tsx";

const PermissionsPage: Component = (): JSX.Element => {
	return (
		<div class="flex flex-col gap-6">
			<PageTitle info={PERMISSION_MESSAGE.DESCRIPTION}>
				{PERMISSION_MESSAGE.TITLE}
			</PageTitle>
			<PermissionMatrix />
		</div>
	);
};

const PermissionsPending: Component = (): JSX.Element => (
	<ListPageSkeleton toolbar={false} pagination={false} />
);

export const Route = createFileRoute("/_authenticated/permissions/")({
	beforeLoad: checkRoutePermissions({ permissions: [PERMISSION.ROLE_READ] }),
	loader: ({ context }) =>
		context.queryClient.ensureQueryData(roleListOptions()),
	component: PermissionsPage,
	pendingComponent: PermissionsPending,
});
