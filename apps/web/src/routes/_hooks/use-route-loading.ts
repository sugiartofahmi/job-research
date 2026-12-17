import { useRouterState } from "@tanstack/solid-router";
import type { Accessor } from "solid-js";

export const useRouteLoading = (): Accessor<boolean> =>
	useRouterState({ select: (state): boolean => state.isLoading });
