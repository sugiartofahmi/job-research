import {
	CardGridSkeleton,
	CardSkeleton,
} from "@app/components/skeleton/card-grid-skeleton";
import { PageHeaderSkeleton } from "@app/components/skeleton/page-header-skeleton";
import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import { DASHBOARD_STATS } from "#/routes/_authenticated/dashboard/_constants/widgets.ts";
import { RouteSkeleton } from "#/routes/_components/route-skeleton.tsx";

export const DashboardSkeleton: Component = (): JSX.Element => (
	<RouteSkeleton>
		<PageHeaderSkeleton />
		<CardGridSkeleton count={DASHBOARD_STATS.length} />
		<div class="grid gap-4 lg:grid-cols-3">
			<CardSkeleton class="h-[240px] lg:col-span-2" />
			<div class="flex flex-col gap-4">
				<CardSkeleton class="h-36" />
				<CardSkeleton class="h-24" />
			</div>
		</div>
	</RouteSkeleton>
);
