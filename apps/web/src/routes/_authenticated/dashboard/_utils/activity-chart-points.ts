import { ACTIVITY_RESOURCE_TYPE } from "@app/activity";
import type { TActivityChartPoint } from "@app/components/charts";
import type { TClientOutputs } from "#/libs/orpc/types.ts";

type TActivity = TClientOutputs["activity"]["list"]["items"][number];

const DEFAULT_DAYS = 7;

export const buildActivityChartPoints = (
	entries: readonly TActivity[],
	days = DEFAULT_DAYS,
): readonly TActivityChartPoint[] => {
	const hasNoEntries = entries.length === 0;
	if (hasNoEntries) return [];

	const countsByDate = new Map<
		string,
		{ primary: number; secondary: number }
	>();

	const today = new Date();
	today.setUTCHours(0, 0, 0, 0);

	for (let dayOffset = days - 1; dayOffset >= 0; dayOffset--) {
		const bucketDate = new Date(today);
		bucketDate.setUTCDate(today.getUTCDate() - dayOffset);
		const isoString = bucketDate.toISOString();
		const dateKey = isoString.slice(0, 10);
		countsByDate.set(dateKey, { primary: 0, secondary: 0 });
	}

	for (const entry of entries) {
		const dateKey = entry.createdAt.slice(0, 10);
		const existing = countsByDate.get(dateKey);
		const hasBucket = !!existing;
		if (!hasBucket) continue;
		const isSession = entry.resourceType === ACTIVITY_RESOURCE_TYPE.SESSION;
		if (isSession) {
			existing.secondary += 1;
		} else {
			existing.primary += 1;
		}
	}

	const points: TActivityChartPoint[] = [];
	for (const [date, counts] of countsByDate) {
		points.push({
			date,
			primary: counts.primary,
			secondary: counts.secondary,
		});
	}

	return points;
};
