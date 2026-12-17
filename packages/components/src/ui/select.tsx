import { Select as SelectPrimitive } from "@kobalte/core/select";
import { CheckIcon, ChevronDownIcon } from "@lucide/solid";
import type { ComponentProps, JSX } from "@solidjs/web";
import { type Component, omit } from "solid-js";
import { match, P } from "ts-pattern";
import { cn } from "../lib/utils.ts";

const SELECT_GUTTER = 4;
const SELECT_ROLE = "combobox";

export type TSelectOption = {
	value: string;
	label: string;
	disabled?: boolean;
};

type TSelectProps = {
	options: readonly TSelectOption[];
	value: string;
	onChange: (value: string) => void;
	placeholder?: string;
	disabled?: boolean;
	children: JSX.Element;
};

type TSelectItemProps = {
	item: ComponentProps<typeof SelectPrimitive.Item<"li">>["item"];
};

const SelectItem: Component<TSelectItemProps> = (props): JSX.Element => (
	<SelectPrimitive.Item
		item={props.item}
		data-slot="select-item"
		class="relative flex w-full cursor-default items-center gap-2 rounded-md py-1.5 pr-8 pl-2 text-sm outline-hidden select-none data-highlighted:bg-accent data-highlighted:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4"
	>
		<SelectPrimitive.ItemLabel>
			{props.item.textValue}
		</SelectPrimitive.ItemLabel>
		<SelectPrimitive.ItemIndicator class="absolute right-2 flex size-3.5 items-center justify-center">
			<CheckIcon class="size-4" />
		</SelectPrimitive.ItemIndicator>
	</SelectPrimitive.Item>
);

const Select: Component<TSelectProps> = (props): JSX.Element => (
	<SelectPrimitive<TSelectOption>
		data-slot="select"
		options={[...props.options]}
		optionValue="value"
		optionTextValue="label"
		optionDisabled="disabled"
		value={{ value: props.value, label: props.value }}
		onChange={(option: TSelectOption | null): void =>
			match(option?.value)
				.with(P.nullish, (): void => undefined)
				.with(props.value, (): void => undefined)
				.otherwise((value): void => props.onChange(value))
		}
		placeholder={props.placeholder}
		disabled={props.disabled}
		disallowEmptySelection
		gutter={SELECT_GUTTER}
		itemComponent={SelectItem}
	>
		{props.children}
	</SelectPrimitive>
);

type TSelectTriggerProps = Omit<
	ComponentProps<typeof SelectPrimitive.Trigger<"button">>,
	"children"
> & {
	size?: "sm" | "default";
};

const SelectTrigger: Component<TSelectTriggerProps> = (props): JSX.Element => {
	const rest = omit(props, "class", "size");

	return (
		<SelectPrimitive.Trigger
			role={SELECT_ROLE}
			data-slot="select-trigger"
			data-size={props.size ?? "default"}
			class={cn(
				"flex w-fit items-center justify-between gap-2 rounded-md border border-input bg-transparent px-3 py-2 text-sm whitespace-nowrap shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 data-[size=default]:h-9 data-[size=sm]:h-8 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:bg-input/30 dark:hover:bg-input/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
				props.class,
			)}
			{...rest}
		>
			<SelectPrimitive.Value<TSelectOption>
				data-slot="select-value"
				class="line-clamp-1 flex items-center gap-2 data-placeholder-shown:text-muted-foreground"
			>
				{(state): JSX.Element => state.selectedOption()?.label}
			</SelectPrimitive.Value>
			<SelectPrimitive.Icon class="flex">
				<ChevronDownIcon class="size-4 opacity-50" />
			</SelectPrimitive.Icon>
		</SelectPrimitive.Trigger>
	);
};

const SelectContent: Component<
	Omit<ComponentProps<typeof SelectPrimitive.Content<"div">>, "children">
> = (props): JSX.Element => {
	const rest = omit(props, "class");

	return (
		<SelectPrimitive.Portal>
			<SelectPrimitive.Content
				data-slot="select-content"
				class={cn(
					"relative z-50 max-h-(--kb-popper-content-available-height) min-w-[8rem] origin-(--kb-select-content-transform-origin) overflow-x-hidden overflow-y-auto rounded-lg border bg-popover text-popover-foreground shadow-md data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95 data-expanded:animate-in data-expanded:fade-in-0 data-expanded:zoom-in-95",
					props.class,
				)}
				{...rest}
			>
				<SelectPrimitive.Listbox class="scroll-my-1 p-1 outline-hidden" />
			</SelectPrimitive.Content>
		</SelectPrimitive.Portal>
	);
};

export { Select, SelectContent, SelectTrigger };
