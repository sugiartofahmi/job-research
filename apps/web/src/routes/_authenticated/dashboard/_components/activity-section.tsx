import type { JSX } from "@solidjs/web";
import { type Component, Loading } from "solid-js";
import { Guard } from "@app/components/guard/guard";
import { CardSkeleton } from "@app/components/skeleton/card-grid-skeleton";
import { PERMISSION } from "@app/permissions";
import { ActivityChartCard } from "#/routes/_authenticated/dashboard/_components/activity-chart-card.tsx";
import { RecentActivity } from "#/routes/_authenticated/dashboard/_components/recent-activity.tsx";
import { useDashboardActivity } from "#/routes/_authenticated/dashboard/_hooks/use-dashboard.ts";

const RECENT_LIMIT = 5;

const ActivityContent: Component = (): JSX.Element => {
	const activity = useDashboardActivity();
	const recentEntries = () => activity().items.slice(0, RECENT_LIMIT);

	return (
		<div class="col-span-full flex flex-col gap-4 lg:col-span-2">
			<ActivityChartCard entries={activity().items} />
			<RecentActivity entries={recentEntries()} />
		</div>
	);
};

const ActivitySkeleton: Component = (): JSX.Element => (
	<CardSkeleton class="col-span-full h-[240px] lg:col-span-2" />
);

export const ActivitySection: Component = (): JSX.Element => (
	<Guard permissions={[PERMISSION.ACTIVITY_READ]}>
		<Loading fallback={<ActivitySkeleton />}>
			<ActivityContent />
		</Loading>
	</Guard>
);
