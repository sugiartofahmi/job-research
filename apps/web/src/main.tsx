import { MotionProvider } from "@app/components/motion/motion-provider";
import { WEB_BASE_PATH } from "@app/contract";
import { APP_MESSAGE } from "@app/messages";
import { type JSX, render } from "@solidjs/web";
import { QueryClientProvider } from "@tanstack/solid-query";
import { createRouter, RouterProvider } from "@tanstack/solid-router";
import { match, P } from "ts-pattern";
import { sessionRefresh } from "#/libs/auth/session.ts";
import { SESSION_REACH } from "#/libs/auth/session-reach.ts";
import { sessionStore } from "#/libs/auth/session-store.ts";
import { queryClient } from "#/libs/tanstack-query/index.ts";
import { AppPermissions } from "#/routes/_components/app-permissions.tsx";
import { AppToaster } from "#/routes/_components/app-toaster.tsx";
import { RouteErrorScreen } from "#/routes/_components/route-error-screen.tsx";
import { RoutePendingScreen } from "#/routes/_components/route-pending-screen.tsx";
import { routeTree } from "./routeTree.gen.ts";
import "./styles.css";

const router = createRouter({
	routeTree,
	basepath: WEB_BASE_PATH,
	context: {
		queryClient,
		reach: SESSION_REACH.UNREACHABLE,
		session: null,
		permissions: [],
	},
	defaultPreload: "intent",
	defaultPendingComponent: RoutePendingScreen,
	defaultErrorComponent: RouteErrorScreen,
	defaultPendingMs: 500,
	defaultPendingMinMs: 300,
});

declare module "@tanstack/solid-router" {
	interface Register {
		router: typeof router;
	}
}

sessionStore.subscribe(() => {
	const { reach, session } = sessionStore.state;
	router.update({
		...router.options,
		context: {
			queryClient,
			reach,
			session,
			permissions: session?.permissions ?? [],
		},
	});
	void router.invalidate();
});

const App = (): JSX.Element => (
	<QueryClientProvider client={queryClient}>
		<MotionProvider>
			<AppPermissions>
				<RouterProvider router={router} />
			</AppPermissions>
			<AppToaster />
		</MotionProvider>
	</QueryClientProvider>
);

const bootstrap = async (): Promise<void> => {
	await sessionRefresh();

	match(document.getElementById("root"))
		.with(P.nullish, (): never => {
			throw new Error(APP_MESSAGE.ROOT_MISSING);
		})
		.otherwise((root): void => {
			root.replaceChildren();
			render(App, root);
		});
};

void bootstrap();
