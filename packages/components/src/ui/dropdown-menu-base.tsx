import { DropdownMenu as DropdownMenuPrimitive } from "@kobalte/core/dropdown-menu";
import type { ComponentProps, JSX, ValidComponent } from "@solidjs/web";
import { type Component, omit } from "solid-js";
import { dialogFocusKeep } from "../lib/dialog-focus.ts";
import type { TPolymorphicProps, TStyledProps } from "../lib/polymorphic.ts";
import { usePopperSide } from "../lib/use-popper-side.ts";
import { cn } from "../lib/utils.ts";

const MENU_GUTTER = 4;

export const DropdownMenu: Component<
	ComponentProps<typeof DropdownMenuPrimitive>
> = (props): JSX.Element => (
	<DropdownMenuPrimitive placement="bottom" gutter={MENU_GUTTER} {...props} />
);

export const DropdownMenuPortal: Component<
	ComponentProps<typeof DropdownMenuPrimitive.Portal>
> = (props): JSX.Element => <DropdownMenuPrimitive.Portal {...props} />;

export const DropdownMenuTrigger = <TElement extends ValidComponent = "button">(
	props: TPolymorphicProps<TElement>,
): JSX.Element => (
	<DropdownMenuPrimitive.Trigger
		data-slot="dropdown-menu-trigger"
		{...(props as TStyledProps)}
	/>
);

export const DropdownMenuContent: Component<
	ComponentProps<typeof DropdownMenuPrimitive.Content<"div">>
> = (props): JSX.Element => {
	const rest = omit(props, "class", "onCloseAutoFocus");
	const side = usePopperSide();

	return (
		<DropdownMenuPrimitive.Portal>
			<DropdownMenuPrimitive.Content
				data-slot="dropdown-menu-content"
				data-side={side()}
				onCloseAutoFocus={(event): void => {
					dialogFocusKeep();
					props.onCloseAutoFocus?.(event);
				}}
				class={cn(
					"z-50 max-h-(--kb-popper-content-available-height) min-w-[8rem] origin-(--kb-menu-content-transform-origin) overflow-x-hidden overflow-y-auto rounded-md border bg-popover p-1 text-popover-foreground shadow-md outline-hidden data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95 data-expanded:animate-in data-expanded:fade-in-0 data-expanded:zoom-in-95",
					props.class,
				)}
				{...rest}
			/>
		</DropdownMenuPrimitive.Portal>
	);
};

export const DropdownMenuGroup: Component<
	ComponentProps<typeof DropdownMenuPrimitive.Group<"div">>
> = (props): JSX.Element => (
	<DropdownMenuPrimitive.Group data-slot="dropdown-menu-group" {...props} />
);

type TDropdownMenuItemProps = {
	inset?: boolean;
	variant?: "default" | "destructive";
	disabled?: boolean;
	closeOnSelect?: boolean;
	textValue?: string;
	onSelect?: () => void;
};

export const DropdownMenuItem = <TElement extends ValidComponent = "div">(
	props: TPolymorphicProps<TElement, TDropdownMenuItemProps>,
): JSX.Element => {
	const rest: TStyledProps = omit(props, "class", "inset", "variant");

	return (
		<DropdownMenuPrimitive.Item
			data-slot="dropdown-menu-item"
			data-inset={props.inset ? "" : undefined}
			data-variant={props.variant ?? "default"}
			class={cn(
				"relative flex cursor-default items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-hidden select-none data-highlighted:bg-accent data-highlighted:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50 data-inset:pl-8 data-[variant=destructive]:text-destructive data-[variant=destructive]:data-highlighted:bg-destructive/10 data-[variant=destructive]:data-highlighted:text-destructive dark:data-[variant=destructive]:data-highlighted:bg-destructive/20 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='text-'])]:text-muted-foreground data-[variant=destructive]:*:[svg]:text-destructive!",
				props.class,
			)}
			{...rest}
		/>
	);
};

type TDropdownMenuLabelProps = ComponentProps<
	typeof DropdownMenuPrimitive.GroupLabel<"span">
> & {
	inset?: boolean;
};

export const DropdownMenuLabel: Component<TDropdownMenuLabelProps> = (
	props,
): JSX.Element => {
	const rest = omit(props, "class", "inset");

	return (
		<DropdownMenuPrimitive.GroupLabel
			data-slot="dropdown-menu-label"
			data-inset={props.inset ? "" : undefined}
			class={cn(
				"block px-2 py-1.5 text-sm font-medium data-inset:pl-8",
				props.class,
			)}
			{...rest}
		/>
	);
};

export const DropdownMenuSeparator: Component<
	ComponentProps<typeof DropdownMenuPrimitive.Separator<"hr">>
> = (props): JSX.Element => {
	const rest = omit(props, "class");

	return (
		<DropdownMenuPrimitive.Separator
			data-slot="dropdown-menu-separator"
			class={cn("-mx-1 my-1 h-px border-0 bg-border", props.class)}
			{...rest}
		/>
	);
};

export const DropdownMenuShortcut: Component<ComponentProps<"span">> = (
	props,
): JSX.Element => {
	const rest = omit(props, "class");

	return (
		<span
			data-slot="dropdown-menu-shortcut"
			class={cn(
				"ml-auto text-xs tracking-widest text-muted-foreground",
				props.class,
			)}
			{...rest}
		/>
	);
};
