import type { JSX } from "@solidjs/web";
import { type Component, Show } from "solid-js";
import { Badge } from "@app/components/ui/badge";
import { Button } from "@app/components/ui/button";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@app/components/ui/popover";
import { TABLE_MESSAGE } from "@app/messages";
import { SlidersHorizontal, X } from "@lucide/solid";

type TFilterPanelProps = {
	activeCount: number;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onApply: () => void;
	onReset: () => void;
	onClear: () => void;
	children: JSX.Element;
};

export const FilterPanel: Component<TFilterPanelProps> = (
	props,
): JSX.Element => (
	<div class="flex items-center gap-1">
		<Popover
			placement="bottom-start"
			open={props.open}
			onOpenChange={props.onOpenChange}
		>
			<PopoverTrigger as={Button} variant="outline" size="sm">
				<SlidersHorizontal />
				{TABLE_MESSAGE.FILTERS}
				<Show when={props.activeCount > 0}>
					<Badge class="h-5 min-w-5 rounded-full px-1.5 tabular-nums">
						{props.activeCount}
					</Badge>
				</Show>
			</PopoverTrigger>
			<PopoverContent class="w-80">
				<form
					class="grid gap-4"
					onSubmit={(event) => {
						event.preventDefault();
						props.onApply();
					}}
				>
					<div class="grid gap-4">{props.children}</div>
					<div class="flex justify-between gap-2">
						<Button
							type="button"
							variant="ghost"
							size="sm"
							onClick={() => props.onReset()}
						>
							{TABLE_MESSAGE.FILTER_RESET}
						</Button>
						<Button type="submit" size="sm">
							{TABLE_MESSAGE.FILTER_APPLY}
						</Button>
					</div>
				</form>
			</PopoverContent>
		</Popover>
		<Show when={props.activeCount > 0}>
			<Button variant="ghost" size="sm" onClick={() => props.onClear()}>
				<X />
				{TABLE_MESSAGE.FILTER_CLEAR}
			</Button>
		</Show>
	</div>
);
