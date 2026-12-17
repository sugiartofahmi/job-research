import { screen } from "@solidjs/testing-library";
import type { JSX } from "@solidjs/web";
import { For } from "solid-js";
import {
	columnVisibilityFeature,
	createColumnHelper,
	flexRender,
	rowPaginationFeature,
	rowSortingFeature,
	type Table,
	tableFeatures,
} from "../index.ts";

export type TUser = { id: string; name: string; age: number };

export const FEATURES = tableFeatures({
	rowSortingFeature,
	rowPaginationFeature,
	columnVisibilityFeature,
});

const helper = createColumnHelper<typeof FEATURES, TUser>();

export const COLUMNS = helper.columns([
	helper.accessor("name", {
		header: "Name",
		cell: (context) => <strong>{context.getValue()}</strong>,
	}),
	helper.accessor("age", { header: "Age" }),
]);

export const ADA: TUser = { id: "1", name: "Ada", age: 36 };
export const GRACE: TUser = { id: "2", name: "Grace", age: 85 };

export const View = (props: {
	table: Table<typeof FEATURES, TUser>;
}): JSX.Element => (
	<table>
		<thead>
			<For each={props.table.getHeaderGroups()}>
				{(group) => (
					<tr>
						<For each={group.headers}>
							{(header) => (
								<th data-sorted={String(header.column.getIsSorted())}>
									{flexRender(
										header.column.columnDef.header,
										header.getContext(),
									)}
								</th>
							)}
						</For>
					</tr>
				)}
			</For>
		</thead>
		<tbody>
			<For each={props.table.getRowModel().rows}>
				{(row) => (
					<tr>
						<For each={row.getVisibleCells()}>
							{(cell) => (
								<td>
									{flexRender(cell.column.columnDef.cell, cell.getContext())}
								</td>
							)}
						</For>
					</tr>
				)}
			</For>
		</tbody>
	</table>
);

export const texts = (role: string): (string | null)[] =>
	screen.queryAllByRole(role).map((node) => node.textContent);
