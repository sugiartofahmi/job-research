import type { ComponentProps, JSX } from "@solidjs/web";
import { type Component, omit } from "solid-js";
import { cn } from "../lib/utils.ts";

type TTableProps = ComponentProps<"table">;
type TTableSectionProps = ComponentProps<"tbody">;
type TTableRowProps = ComponentProps<"tr">;
type TTableHeadProps = ComponentProps<"th">;
type TTableCellProps = ComponentProps<"td">;

export const Table: Component<TTableProps> = (props): JSX.Element => {
	const rest = omit(props, "class");

	return (
		<div class="w-full overflow-x-auto rounded-xl border border-border">
			<table class={cn("w-full text-sm", props.class)} {...rest} />
		</div>
	);
};

export const TableHeader: Component<TTableSectionProps> = (
	props,
): JSX.Element => {
	const rest = omit(props, "class");

	return (
		<thead
			class={cn("border-b border-border bg-muted", props.class)}
			{...rest}
		/>
	);
};

export const TableBody: Component<TTableSectionProps> = (
	props,
): JSX.Element => {
	const rest = omit(props, "class");

	return <tbody class={cn("divide-y divide-border", props.class)} {...rest} />;
};

export const TableRow: Component<TTableRowProps> = (props): JSX.Element => {
	const rest = omit(props, "class");

	return <tr class={cn("hover:bg-muted/50", props.class)} {...rest} />;
};

export const TableHead: Component<TTableHeadProps> = (props): JSX.Element => {
	const rest = omit(props, "class");

	return (
		<th
			class={cn(
				"px-4 py-2 text-left font-medium text-muted-foreground",
				props.class,
			)}
			{...rest}
		/>
	);
};

export const TableCell: Component<TTableCellProps> = (props): JSX.Element => {
	const rest = omit(props, "class");

	return <td class={cn("px-4 py-3 align-middle", props.class)} {...rest} />;
};
