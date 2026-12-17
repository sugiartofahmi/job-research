import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import type { TPermission } from "@app/permissions";
import type { TMe } from "@app/schemas";
import type { QueryClient } from "@tanstack/solid-query";
import { createRootRouteWithContext, Outlet } from "@tanstack/solid-router";
import type { TSessionReach } from "#/libs/auth/session-reach.ts";
import { NotFoundScreen } from "#/routes/_components/not-found-screen.tsx";
import { RouteErrorScreen } from "#/routes/_components/route-error-screen.tsx";

type TRouterContext = {
	queryClient: QueryClient;
	reach: TSessionReach;
	session: TMe | null;
	permissions: readonly TPermission[];
};

const RootLayout: Component = (): JSX.Element => <Outlet />;

export const Route = createRootRouteWithContext<TRouterContext>()({
	component: RootLayout,
	errorComponent: RouteErrorScreen,
	notFoundComponent: NotFoundScreen,
});
