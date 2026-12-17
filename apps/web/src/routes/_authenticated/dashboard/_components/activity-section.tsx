import type { JSX } from "@solidjs/web";
import { type Component, Loading } from "solid-js";
import { Guard } from "@app/components/guard/guard";
import { CardSkeleton } from "@app/components/skeleton/card-grid-skeleton";
import { PERMISSION } from "@app/permissions";
import { useDashboardActivity } from "#/routes/_authenticated/dashboard/_hooks/use-dashboard.ts";
import { RecentActivity } from "#/routes/_authenticated/dashboard/_components/recent-activity.tsx";

const ActivityContent: Component = (): JSX.Element => {
	const activity = useDashboardActivity();

	return <RecentActivity entries={activity().items} />;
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
