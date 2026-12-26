import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import { createFileRoute, Outlet, redirect } from "@tanstack/solid-router";
import { match, P } from "ts-pattern";
import { EServerUnreachable } from "#/libs/auth/server-unreachable.ts";
import { SESSION_REACH } from "#/libs/auth/session-reach.ts";
import { NexusMeshBg } from "#/routes/_components/nexus-mesh-bg.tsx";
import { PageTransition } from "#/routes/_components/page-transition.tsx";

const PublicLayout: Component = (): JSX.Element => (
	<div class="relative min-h-svh overflow-hidden bg-background bg-spotlight-amethyst">
		<NexusMeshBg />
		<div class="relative z-10">
			<PageTransition>
				<Outlet />
			</PageTransition>
		</div>
	</div>
);

export const Route = createFileRoute("/_public")({
	beforeLoad: ({ context }) => {
		match(context)
			.with({ reach: SESSION_REACH.UNREACHABLE }, () => {
				throw new EServerUnreachable();
			})
			.with({ session: P.nullish }, () => undefined)
			.otherwise(() => {
				throw redirect({ to: "/dashboard" });
			});
	},
	component: PublicLayout,
});
