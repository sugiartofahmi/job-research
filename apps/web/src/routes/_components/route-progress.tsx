import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import { ProgressBar } from "@app/components/ui/progress-bar";
import { useRouteLoading } from "#/routes/_hooks/use-route-loading.ts";

export const RouteProgress: Component = (): JSX.Element => {
	const loading = useRouteLoading();

	return <ProgressBar active={loading()} class="absolute inset-x-0 bottom-0" />;
};
