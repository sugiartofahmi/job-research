import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import { ListPageSkeleton } from "#/routes/_components/list-page-skeleton.tsx";

export const RoutePendingScreen: Component = (): JSX.Element => (
	<ListPageSkeleton />
);
