import { ActivityChart } from "@app/components/charts";
import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
} from "@app/components/ui/card";
import { DASHBOARD_MESSAGE } from "@app/messages";
import type { JSX } from "@solidjs/web";
import { type Component, createMemo } from "solid-js";
import type { TClientOutputs } from "#/libs/orpc/types.ts";
import { buildActivityChartPoints } from "#/routes/_authenticated/dashboard/_utils/activity-chart-points.ts";

type TActivity = TClientOutputs["activity"]["list"]["items"][number];

type TActivityChartCardProps = {
	entries: readonly TActivity[];
};

export const ActivityChartCard: Component<TActivityChartCardProps> = (
	props,
): JSX.Element => {
	const chartPoints = createMemo(() => buildActivityChartPoints(props.entries));

	return (
		<Card class="border border-white/[0.08] bg-surface/85 backdrop-blur-xl">
			<CardHeader>
				<CardTitle class="text-sm font-medium text-muted-foreground">
					{DASHBOARD_MESSAGE.RECENT_ACTIVITY}
				</CardTitle>
			</CardHeader>
			<CardContent>
				<ActivityChart
					points={chartPoints()}
					primaryLabel="Actions"
					secondaryLabel="Sessions"
					emptyMessage={DASHBOARD_MESSAGE.RECENT_ACTIVITY_EMPTY}
				/>
			</CardContent>
		</Card>
	);
};
