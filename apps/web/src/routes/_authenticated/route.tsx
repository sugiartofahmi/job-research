import { Separator } from "@app/components/ui/separator";
import {
	SidebarInset,
	SidebarProvider,
	SidebarTrigger,
} from "@app/components/ui/sidebar";
import type { JSX } from "@solidjs/web";
import { createFileRoute, Outlet, redirect } from "@tanstack/solid-router";
import type { Component } from "solid-js";
import { match, P } from "ts-pattern";
import { EServerUnreachable } from "#/libs/auth/server-unreachable.ts";
import { SESSION_REACH } from "#/libs/auth/session-reach.ts";
import { AppSidebar } from "#/routes/_authenticated/_components/app-sidebar.tsx";
import { CreditBalanceBadge } from "#/routes/_authenticated/_components/credit-balance-badge.tsx";
import { RouteProgress } from "#/routes/_components/route-progress.tsx";
import { PageTransition } from "#/routes/_components/page-transition.tsx";

const AuthenticatedLayout: Component = (): JSX.Element => (
	<SidebarProvider>
		<AppSidebar />
		<SidebarInset>
			<header class="relative flex h-16 shrink-0 items-center gap-2 border-b border-border/80 bg-surface/80 px-4 backdrop-blur-md">
				<SidebarTrigger class="-ml-1" />
				<Separator orientation="vertical" class="mr-2 !h-4" />
				<RouteProgress />
				<div class="ml-auto flex items-center gap-2">
					<CreditBalanceBadge />
				</div>
			</header>
			<div class="min-w-0 flex-1 overflow-y-auto p-6">
				<div class="mx-auto w-full max-w-7xl">
					<PageTransition>
						<Outlet />
					</PageTransition>
				</div>
			</div>
		</SidebarInset>
	</SidebarProvider>
);

export const Route = createFileRoute("/_authenticated")({
	beforeLoad: ({ context, location }) => {
		match(context)
			.with({ reach: SESSION_REACH.UNREACHABLE }, () => {
				throw new EServerUnreachable();
			})
			.with({ session: P.nullish }, () => {
				throw redirect({ to: "/login", search: { redirect: location.href } });
			})
			.otherwise(() => undefined);
	},
	component: AuthenticatedLayout,
});
