import { Button } from "@app/components/ui/button";
import { SORT_DIRECTION, type TSortDirection } from "@app/schemas";
import { ArrowDown, ArrowUp, ChevronsUpDown } from "@lucide/solid";
import type { JSX } from "@solidjs/web";
import { type Component, Match, Switch } from "solid-js";

type TDataTableSortButtonProps = {
	label: JSX.Element;
	sorted: false | TSortDirection;
	onToggle: () => void;
};

export const DataTableSortButton: Component<TDataTableSortButtonProps> = (
	props,
): JSX.Element => (
	<Button
		variant="ghost"
		size="sm"
		class="-ml-3 h-8 gap-1.5 font-medium text-muted-foreground hover:text-foreground data-[sorted=true]:text-foreground"
		data-sorted={String(props.sorted !== false)}
		onClick={() => props.onToggle()}
	>
		{props.label}
		<Switch fallback={<ChevronsUpDown class="size-3.5 opacity-50" />}>
			<Match when={props.sorted === SORT_DIRECTION.ASC}>
				<ArrowUp class="size-3.5" />
			</Match>
			<Match when={props.sorted === SORT_DIRECTION.DESC}>
				<ArrowDown class="size-3.5" />
			</Match>
		</Switch>
	</Button>
);
