import { A } from "@mobily/ts-belt";
import { useRouterState } from "@tanstack/solid-router";
import type { Accessor } from "solid-js";

export const usePageTransitionKey = (): Accessor<string> =>
	useRouterState({
		select: (state): string =>
			A.last(state.matches)?.pathname ?? state.location.pathname,
	});
