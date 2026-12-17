import { Tooltip as TooltipPrimitive } from "@kobalte/core/tooltip";
import type { ComponentProps, JSX, ValidComponent } from "@solidjs/web";
import { type Component, omit } from "solid-js";
import type { TPolymorphicProps, TStyledProps } from "../lib/polymorphic.ts";
import { usePopperSide } from "../lib/use-popper-side.ts";
import { cn } from "../lib/utils.ts";

const TOOLTIP_DELAY = { OPEN: 0, CLOSE: 0 } as const;
const ARROW_SIZE = 16;

const Tooltip: Component<ComponentProps<typeof TooltipPrimitive>> = (
	props,
): JSX.Element => (
	<TooltipPrimitive
		placement="top"
		openDelay={TOOLTIP_DELAY.OPEN}
		closeDelay={TOOLTIP_DELAY.CLOSE}
		{...props}
	/>
);

const TooltipTrigger = <TElement extends ValidComponent = "button">(
	props: TPolymorphicProps<TElement>,
): JSX.Element => (
	<TooltipPrimitive.Trigger
		data-slot="tooltip-trigger"
		{...(props as TStyledProps)}
	/>
);

const TooltipContent: Component<
	ComponentProps<typeof TooltipPrimitive.Content<"div">>
> = (props): JSX.Element => {
	const rest = omit(props, "class", "children");
	const side = usePopperSide();

	return (
		<TooltipPrimitive.Portal>
			<TooltipPrimitive.Content
				data-slot="tooltip-content"
				data-side={side()}
				class={cn(
					"z-50 w-fit origin-(--kb-tooltip-content-transform-origin) animate-in rounded-md bg-foreground px-3 py-1.5 text-xs text-balance text-background fade-in-0 zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
					props.class,
				)}
				{...rest}
			>
				{props.children}
				<TooltipPrimitive.Arrow size={ARROW_SIZE} />
			</TooltipPrimitive.Content>
		</TooltipPrimitive.Portal>
	);
};

export { Tooltip, TooltipContent, TooltipTrigger };
