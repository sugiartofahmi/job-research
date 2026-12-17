import type { JSX } from "@solidjs/web";
import { type Component, Repeat, Show } from "solid-js";
import { Skeleton } from "../ui/skeleton.tsx";

const TABLE_SKELETON_DEFAULT = {
	ROWS: 5,
	COLUMNS: 4,
} as const;

type TTableSkeletonRowProps = {
	columns: number;
};

type TTableSkeletonProps = {
	rows?: number;
	columns?: number;
	toolbar?: boolean;
	pagination?: boolean;
};

const TableSkeletonRow: Component<TTableSkeletonRowProps> = (
	props,
): JSX.Element => (
	<div class="flex gap-6 px-4 py-4">
		<Repeat count={props.columns}>
			{(): JSX.Element => <Skeleton class="h-4 flex-1" />}
		</Repeat>
	</div>
);

export const TableSkeleton: Component<TTableSkeletonProps> = (
	props,
): JSX.Element => {
	const columns = (): number => props.columns ?? TABLE_SKELETON_DEFAULT.COLUMNS;

	return (
		<div class="flex flex-col gap-4">
			<Show when={props.toolbar !== false}>
				<div class="flex items-center justify-between gap-4">
					<Skeleton class="h-9 w-full max-w-sm" />
					<Skeleton class="h-9 w-28 shrink-0" />
				</div>
			</Show>
			<div class="overflow-hidden rounded-xl border border-border">
				<div class="border-b border-border bg-muted">
					<TableSkeletonRow columns={columns()} />
				</div>
				<div class="divide-y divide-border">
					<Repeat count={props.rows ?? TABLE_SKELETON_DEFAULT.ROWS}>
						{(): JSX.Element => <TableSkeletonRow columns={columns()} />}
					</Repeat>
				</div>
			</div>
			<Show when={props.pagination !== false}>
				<div class="flex items-center justify-between gap-4">
					<Skeleton class="h-9 w-40" />
					<Skeleton class="h-9 w-64" />
				</div>
			</Show>
		</div>
	);
};
