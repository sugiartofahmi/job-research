import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import { PERMISSION } from "@app/permissions";
import { createFileRoute } from "@tanstack/solid-router";
import { checkRoutePermissions } from "#/libs/auth/route-guard.ts";
import { RolePage } from "#/routes/_authenticated/roles/_components/role-page.tsx";
import { RolePageSkeleton } from "#/routes/_authenticated/roles/_components/role-page-skeleton.tsx";
import {
	roleGetOptions,
	useRoleGet,
} from "#/routes/_authenticated/roles/_hooks/use-roles.ts";

const RoleEditPage: Component = (): JSX.Element => {
	const params = Route.useParams();
	const role = useRoleGet(() => params().key);

	return <RolePage role={role()} readOnly={role().fixed} editable={false} />;
};

export const Route = createFileRoute("/_authenticated/roles/$key/edit")({
	beforeLoad: checkRoutePermissions({
		permissions: [PERMISSION.ROLE_READ, PERMISSION.ROLE_UPDATE],
	}),
	loader: ({ context, params }) =>
		context.queryClient.ensureQueryData(roleGetOptions(params.key)),
	component: RoleEditPage,
	pendingComponent: RolePageSkeleton,
});
