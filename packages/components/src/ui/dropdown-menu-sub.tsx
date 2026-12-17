import { DropdownMenu as DropdownMenuPrimitive } from "@kobalte/core/dropdown-menu";
import { ChevronRightIcon } from "@lucide/solid";
import type { ComponentProps, JSX } from "@solidjs/web";
import { type Component, omit } from "solid-js";
import { usePopperSide } from "../lib/use-popper-side.ts";
import { cn } from "../lib/utils.ts";

export const DropdownMenuSub: Component<
	ComponentProps<typeof DropdownMenuPrimitive.Sub>
> = (props): JSX.Element => <DropdownMenuPrimitive.Sub {...props} />;

type TDropdownMenuSubTriggerProps = ComponentProps<
	typeof DropdownMenuPrimitive.SubTrigger<"div">
> & {
	inset?: boolean;
};

export const DropdownMenuSubTrigger: Component<TDropdownMenuSubTriggerProps> = (
	props,
): JSX.Element => {
	const rest = omit(props, "class", "inset", "children");

	return (
		<DropdownMenuPrimitive.SubTrigger
			data-slot="dropdown-menu-sub-trigger"
			data-inset={props.inset ? "" : undefined}
			class={cn(
				"flex cursor-default items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-hidden select-none data-highlighted:bg-accent data-highlighted:text-accent-foreground data-inset:pl-8 data-expanded:bg-accent data-expanded:text-accent-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='text-'])]:text-muted-foreground",
				props.class,
			)}
			{...rest}
		>
			{props.children}
			<ChevronRightIcon class="ml-auto size-4" />
		</DropdownMenuPrimitive.SubTrigger>
	);
};

export const DropdownMenuSubContent: Component<
	ComponentProps<typeof DropdownMenuPrimitive.SubContent<"div">>
> = (props): JSX.Element => {
	const rest = omit(props, "class");
	const side = usePopperSide();

	return (
		<DropdownMenuPrimitive.Portal>
			<DropdownMenuPrimitive.SubContent
				data-slot="dropdown-menu-sub-content"
				data-side={side()}
				class={cn(
					"z-50 min-w-[8rem] origin-(--kb-menu-content-transform-origin) overflow-hidden rounded-md border bg-popover p-1 text-popover-foreground shadow-lg outline-hidden data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95 data-expanded:animate-in data-expanded:fade-in-0 data-expanded:zoom-in-95",
					props.class,
				)}
				{...rest}
			/>
		</DropdownMenuPrimitive.Portal>
	);
};
