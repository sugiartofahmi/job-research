import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import { createFileRoute, Outlet, redirect } from "@tanstack/solid-router";
import { match, P } from "ts-pattern";
import { EServerUnreachable } from "#/libs/auth/server-unreachable.ts";
import { SESSION_REACH } from "#/libs/auth/session-reach.ts";
import { PageTransition } from "#/routes/_components/page-transition.tsx";

const PublicLayout: Component = (): JSX.Element => (
	<PageTransition>
		<Outlet />
	</PageTransition>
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
