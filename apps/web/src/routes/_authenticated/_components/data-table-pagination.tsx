import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import { Button } from "@app/components/ui/button";
import {
	Select,
	SelectContent,
	SelectTrigger,
	type TSelectOption,
} from "@app/components/ui/select";
import { TABLE_MESSAGE } from "@app/messages";
import { A } from "@mobily/ts-belt";
import {
	ChevronLeft,
	ChevronRight,
	ChevronsLeft,
	ChevronsRight,
} from "@lucide/solid";
import { PAGE_SIZES } from "#/libs/table/page-sizes.ts";

type TDataTablePaginationProps = {
	pageIndex: number;
	pageSize: number;
	pageCount: number;
	rowCount: number;
	canPrevious: boolean;
	canNext: boolean;
	onPageIndexChange: (index: number) => void;
	onPageSizeChange: (size: number) => void;
};

const PAGE_SIZE_OPTIONS: readonly TSelectOption[] = A.map(
	PAGE_SIZES,
	(size) => ({ value: String(size), label: String(size) }),
);

const rangeLabel = (props: TDataTablePaginationProps): string => {
	const from = Math.min(props.pageIndex * props.pageSize + 1, props.rowCount);
	const to = Math.min((props.pageIndex + 1) * props.pageSize, props.rowCount);
	return `${from}-${to} ${TABLE_MESSAGE.OF} ${props.rowCount}`;
};

export const DataTablePagination: Component<TDataTablePaginationProps> = (
	props,
): JSX.Element => (
	<div class="flex flex-wrap items-center justify-between gap-4 text-sm text-muted-foreground">
		<div class="flex items-center gap-2">
			<span>{TABLE_MESSAGE.ROWS_PER_PAGE}</span>
			<Select
				options={PAGE_SIZE_OPTIONS}
				value={String(props.pageSize)}
				onChange={(value) => props.onPageSizeChange(Number(value))}
			>
				<SelectTrigger size="sm" class="w-20" />
				<SelectContent />
			</Select>
		</div>
		<div class="flex items-center gap-4">
			<span>{rangeLabel(props)}</span>
			<span>
				{TABLE_MESSAGE.PAGE} {props.pageIndex + 1} {TABLE_MESSAGE.OF}{" "}
				{Math.max(props.pageCount, 1)}
			</span>
			<div class="flex items-center gap-1">
				<Button
					variant="outline"
					size="icon-sm"
					aria-label={TABLE_MESSAGE.FIRST_PAGE}
					disabled={!props.canPrevious}
					onClick={() => props.onPageIndexChange(0)}
				>
					<ChevronsLeft />
				</Button>
				<Button
					variant="outline"
					size="icon-sm"
					aria-label={TABLE_MESSAGE.PREVIOUS_PAGE}
					disabled={!props.canPrevious}
					onClick={() => props.onPageIndexChange(props.pageIndex - 1)}
				>
					<ChevronLeft />
				</Button>
				<Button
					variant="outline"
					size="icon-sm"
					aria-label={TABLE_MESSAGE.NEXT_PAGE}
					disabled={!props.canNext}
					onClick={() => props.onPageIndexChange(props.pageIndex + 1)}
				>
					<ChevronRight />
				</Button>
				<Button
					variant="outline"
					size="icon-sm"
					aria-label={TABLE_MESSAGE.LAST_PAGE}
					disabled={!props.canNext}
					onClick={() => props.onPageIndexChange(props.pageCount - 1)}
				>
					<ChevronsRight />
				</Button>
			</div>
		</div>
	</div>
);
