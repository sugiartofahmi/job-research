import type { JSX } from "@solidjs/web";
import { formatDateTime, orDash } from "@app/format";
import {
	ACTIVITY_ACTION_LABEL,
	ACTIVITY_ENTITY_LABEL,
	ACTIVITY_MESSAGE,
} from "@app/messages";
import {
	ACTIVITY_SORT,
	type TActivity,
	type TActivityList,
	type TActivitySort,
	type TSortDirection,
} from "@app/schemas";
import { createColumnHelper, type Table } from "@app/solid/table";
import type { TTableFeatures } from "#/libs/table/features.ts";
import type { TListChange } from "#/libs/table/list-patch.ts";
import { useServerTable } from "#/routes/_authenticated/_hooks/use-server-table.ts";
import { metadataLabel } from "#/routes/_authenticated/activity/_utils/metadata-label.ts";

const helper = createColumnHelper<TTableFeatures, TActivity>();

const getRowId = (entry: TActivity): string => entry.id;

const SORT_KEYS: readonly TActivitySort[] = [
	ACTIVITY_SORT.CREATED_AT,
	ACTIVITY_SORT.ACTION,
	ACTIVITY_SORT.RESOURCE_TYPE,
];

const columns = helper.columns([
	helper.accessor("createdAt", {
		header: ACTIVITY_MESSAGE.COLUMN_WHEN,
		meta: { class: "whitespace-nowrap text-muted-foreground" },
		cell: (context): string => formatDateTime(context.getValue()),
	}),
	helper.accessor("actorEmail", {
		header: ACTIVITY_MESSAGE.COLUMN_ACTOR,
		enableSorting: false,
		cell: (context): string => orDash(context.getValue()),
	}),
	helper.accessor("action", {
		header: ACTIVITY_MESSAGE.COLUMN_ACTION,
		cell: (context): string => ACTIVITY_ACTION_LABEL[context.getValue()],
	}),
	helper.accessor("resourceType", {
		header: ACTIVITY_MESSAGE.COLUMN_ENTITY,
		cell: (context): JSX.Element => (
			<>
				<span class="text-muted-foreground">
					{ACTIVITY_ENTITY_LABEL[context.getValue()]}
				</span>{" "}
				<code class="text-xs text-muted-foreground">
					{context.row.original.resourceId}
				</code>
			</>
		),
	}),
	helper.accessor("metadata", {
		header: ACTIVITY_MESSAGE.COLUMN_DETAILS,
		enableSorting: false,
		meta: { class: "max-w-xs truncate text-xs text-muted-foreground" },
		cell: (context): JSX.Element => (
			<span title={metadataLabel(context.getValue())}>
				{metadataLabel(context.getValue())}
			</span>
		),
	}),
]);

export type TActivityTableInput = {
	list: TActivityList;
	sortBy: TActivitySort;
	sortDir: TSortDirection;
	onChange: TListChange<TActivitySort>;
};

export const useActivityTable = (
	input: TActivityTableInput,
): Table<TTableFeatures, TActivity> =>
	useServerTable<TActivity, TActivitySort>({
		columns,
		get data(): readonly TActivity[] {
			return input.list.items;
		},
		getRowId,
		get total(): number {
			return input.list.total;
		},
		get page(): number {
			return input.list.page;
		},
		get pageSize(): number {
			return input.list.pageSize;
		},
		get sortBy(): TActivitySort {
			return input.sortBy;
		},
		get sortDir(): TSortDirection {
			return input.sortDir;
		},
		sortKeys: SORT_KEYS,
		onChange: (patch): void => input.onChange(patch),
	});
