import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import { ACTIVITY_MESSAGE } from "@app/messages";
import { DataTable } from "#/routes/_authenticated/_components/data-table.tsx";
import { ActivityFilters } from "#/routes/_authenticated/activity/_components/activity-filters.tsx";
import {
	type TActivityTableInput,
	useActivityTable,
} from "#/routes/_authenticated/activity/_hooks/use-activity-table.tsx";

export const ActivityTable: Component<TActivityTableInput> = (
	props,
): JSX.Element => {
	const table = useActivityTable(props);

	return (
		<DataTable
			table={table}
			emptyMessage={ACTIVITY_MESSAGE.EMPTY}
			toolbar={<ActivityFilters />}
			paginated
		/>
	);
};
