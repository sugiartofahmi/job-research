import { cleanup, render, screen } from "@solidjs/testing-library";
import type { JSX } from "@solidjs/web";
import { type Component, createSignal, flush } from "solid-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createTable, type SortingState, type Table } from "../index.ts";
import {
	ADA,
	COLUMNS,
	FEATURES,
	GRACE,
	type TUser,
	texts,
	View,
} from "./table-fixture.tsx";

const warned = vi.fn();

beforeEach(() => {
	warned.mockClear();
	vi.spyOn(console, "warn").mockImplementation(warned);
	vi.spyOn(console, "error").mockImplementation(warned);
});

afterEach(() => {
	cleanup();
	expect(warned.mock.calls).toEqual([]);
	vi.restoreAllMocks();
});

describe("createTable", () => {
	it("renders templates and follows new data", () => {
		const [data, setData] = createSignal<readonly TUser[]>([ADA]);
		render(() => {
			const table = createTable({
				features: FEATURES,
				columns: COLUMNS,
				get data() {
					return data();
				},
				getRowId: (row: TUser): string => row.id,
			});
			return <View table={table} />;
		});

		expect(texts("columnheader")).toEqual(["Name", "Age"]);
		expect(texts("cell")).toEqual(["Ada", "36"]);
		expect(screen.getByText("Ada").tagName).toBe("STRONG");

		setData([GRACE, ADA]);
		flush();
		expect(texts("cell")).toEqual(["Grace", "85", "Ada", "36"]);
	});

	it("reads reactive options in a component without a warning", () => {
		const [data, setData] = createSignal<readonly TUser[]>([ADA]);
		const List: Component = (): JSX.Element => {
			const table = createTable({
				features: FEATURES,
				columns: COLUMNS,
				get data() {
					return data();
				},
				get state() {
					return { sorting: [{ id: "name", desc: data().length > 1 }] };
				},
			});
			return <View table={table} />;
		};
		render(() => <List />);

		setData([ADA, GRACE]);
		flush();
		expect(texts("cell")).toEqual(["Ada", "36", "Grace", "85"]);
	});

	it("hides and shows a column", () => {
		let table!: Table<typeof FEATURES, TUser>;
		render(() => {
			table = createTable({
				features: FEATURES,
				columns: COLUMNS,
				data: [ADA],
				initialState: { columnVisibility: { age: false } },
			});
			return <View table={table} />;
		});

		expect(texts("columnheader")).toEqual(["Name"]);
		table.getColumn("age")?.toggleVisibility();
		flush();
		expect(texts("columnheader")).toEqual(["Name", "Age"]);
		expect(texts("cell")).toEqual(["Ada", "36"]);
	});

	it("reads controlled sorting and reports a change", () => {
		const [sorting, setSorting] = createSignal<SortingState>([
			{ id: "name", desc: false },
		]);
		let table!: Table<typeof FEATURES, TUser>;
		render(() => {
			table = createTable({
				features: FEATURES,
				columns: COLUMNS,
				data: [ADA, GRACE],
				manualSorting: true,
				enableSortingRemoval: false,
				get state() {
					return { sorting: sorting() };
				},
				onSortingChange: (updater): void => {
					setSorting((previous) =>
						typeof updater === "function" ? updater(previous) : updater,
					);
				},
			});
			return <View table={table} />;
		});

		const sorted = (): (string | undefined)[] =>
			screen.getAllByRole("columnheader").map((node) => node.dataset.sorted);
		expect(sorted()).toEqual(["asc", "false"]);

		table.getColumn("name")?.toggleSorting();
		flush();
		expect(sorting()).toEqual([{ id: "name", desc: true }]);
		expect(sorted()).toEqual(["desc", "false"]);
	});

	it("counts pages from the server total", () => {
		const [page, setPage] = createSignal(0);
		const [total, setTotal] = createSignal(45);
		let table!: Table<typeof FEATURES, TUser>;
		render(() => {
			table = createTable({
				features: FEATURES,
				columns: COLUMNS,
				data: [ADA],
				manualPagination: true,
				get rowCount() {
					return total();
				},
				get state() {
					return { pagination: { pageIndex: page(), pageSize: 20 } };
				},
				onPaginationChange: (updater): void => {
					const previous = { pageIndex: page(), pageSize: 20 };
					const next =
						typeof updater === "function" ? updater(previous) : updater;
					setPage(next.pageIndex);
				},
			});
			return (
				<output>
					{`${table.atoms.pagination.get().pageIndex + 1}/${table.getPageCount()} ${table.getCanNextPage()}`}
				</output>
			);
		});

		const output = screen.getByRole("status");
		expect(output.textContent).toBe("1/3 true");
		table.setPageIndex(2);
		flush();
		expect(output.textContent).toBe("3/3 false");
		setTotal(100);
		flush();
		expect(output.textContent).toBe("3/5 true");
	});
});
