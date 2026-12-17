import { DropdownMenu as DropdownMenuPrimitive } from "@kobalte/core/dropdown-menu";
import { CheckIcon, CircleIcon } from "@lucide/solid";
import type { ComponentProps, JSX } from "@solidjs/web";
import { type Component, omit } from "solid-js";
import { cn } from "../lib/utils.ts";

const SELECTION_ITEM_CLASS =
	"relative flex cursor-default items-center gap-2 rounded-sm py-1.5 pr-2 pl-8 text-sm outline-hidden select-none data-highlighted:bg-accent data-highlighted:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4";

type TSelectionIndicatorProps = {
	children: JSX.Element;
};

const SelectionIndicator: Component<TSelectionIndicatorProps> = (
	props,
): JSX.Element => (
	<span class="pointer-events-none absolute left-2 flex size-3.5 items-center justify-center">
		<DropdownMenuPrimitive.ItemIndicator>
			{props.children}
		</DropdownMenuPrimitive.ItemIndicator>
	</span>
);

export const DropdownMenuCheckboxItem: Component<
	ComponentProps<typeof DropdownMenuPrimitive.CheckboxItem<"div">>
> = (props): JSX.Element => {
	const rest = omit(props, "class", "children");

	return (
		<DropdownMenuPrimitive.CheckboxItem
			data-slot="dropdown-menu-checkbox-item"
			class={cn(SELECTION_ITEM_CLASS, props.class)}
			{...rest}
		>
			<SelectionIndicator>
				<CheckIcon class="size-4" />
			</SelectionIndicator>
			{props.children}
		</DropdownMenuPrimitive.CheckboxItem>
	);
};

export const DropdownMenuRadioGroup: Component<
	ComponentProps<typeof DropdownMenuPrimitive.RadioGroup<"div">>
> = (props): JSX.Element => (
	<DropdownMenuPrimitive.RadioGroup
		data-slot="dropdown-menu-radio-group"
		{...props}
	/>
);

export const DropdownMenuRadioItem: Component<
	ComponentProps<typeof DropdownMenuPrimitive.RadioItem<"div">>
> = (props): JSX.Element => {
	const rest = omit(props, "class", "children");

	return (
		<DropdownMenuPrimitive.RadioItem
			data-slot="dropdown-menu-radio-item"
			class={cn(SELECTION_ITEM_CLASS, props.class)}
			{...rest}
		>
			<SelectionIndicator>
				<CircleIcon class="size-2 fill-current" />
			</SelectionIndicator>
			{props.children}
		</DropdownMenuPrimitive.RadioItem>
	);
};
