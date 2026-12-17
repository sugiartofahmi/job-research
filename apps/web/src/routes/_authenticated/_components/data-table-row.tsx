import { MotionTableRow } from "@app/components/motion/motion-table-row";
import { TableCell } from "@app/components/ui/table";
import {
	type Cell,
	flexRender,
	type Row,
	type RowData,
} from "@app/solid/table";
import type { JSX } from "@solidjs/web";
import { createMemo, For } from "solid-js";
import type { TTableFeatures } from "#/libs/table/features.ts";
import { rowOpenProps } from "#/libs/table/row-open.ts";

type TCell<TData extends RowData> = Cell<TTableFeatures, TData, unknown>;

type TCellContentProps<TData extends RowData> = {
	cell: TCell<TData>;
};

const sameContent = <TData extends RowData>(
	previous: TCell<TData>,
	next: TCell<TData>,
): boolean =>
	previous.row.original === next.row.original &&
	previous.column === next.column;

const CellContent = <TData extends RowData>(
	props: TCellContentProps<TData>,
): JSX.Element => {
	const cell = createMemo<TCell<TData>>(() => props.cell, {
		equals: sameContent<TData>,
	});

	return <>{flexRender(cell().column.columnDef.cell, cell().getContext())}</>;
};

type TDataTableRowProps<TData extends RowData> = {
	row: Row<TTableFeatures, TData>;
	index: number;
	onOpen?: (row: TData) => void;
};

export const DataTableRow = <TData extends RowData>(
	props: TDataTableRowProps<TData>,
): JSX.Element => {
	const open = (): (() => void) | undefined =>
		props.onOpen && ((): void => props.onOpen?.(props.row.original));

	return (
		<MotionTableRow index={props.index} {...rowOpenProps(open())}>
			<For each={props.row.getVisibleCells()} keyed={(cell): string => cell.id}>
				{(cell): JSX.Element => (
					<TableCell class={cell().column.columnDef.meta?.class}>
						<CellContent cell={cell()} />
					</TableCell>
				)}
			</For>
		</MotionTableRow>
	);
};
