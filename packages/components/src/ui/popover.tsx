import { Popover as PopoverPrimitive } from "@kobalte/core/popover";
import type { ComponentProps, JSX, ValidComponent } from "@solidjs/web";
import {
	type Component,
	createSignal,
	omit,
	type ParentComponent,
} from "solid-js";
import type { TPolymorphicProps, TStyledProps } from "../lib/polymorphic.ts";
import { usePopoverFocus } from "../lib/use-popover-focus.ts";
import { usePopperSide } from "../lib/use-popper-side.ts";
import { cn } from "../lib/utils.ts";

const POPOVER_GUTTER = 4;

export const Popover: Component<ComponentProps<typeof PopoverPrimitive>> = (
	props,
): JSX.Element => (
	<PopoverPrimitive placement="bottom" gutter={POPOVER_GUTTER} {...props} />
);

export const PopoverTrigger = <TElement extends ValidComponent = "button">(
	props: TPolymorphicProps<TElement>,
): JSX.Element => (
	<PopoverPrimitive.Trigger
		data-slot="popover-trigger"
		{...(props as TStyledProps)}
	/>
);

type TPopoverBodyProps = {
	content: HTMLElement | undefined;
};

const PopoverBody: ParentComponent<TPopoverBodyProps> = (
	props,
): JSX.Element => {
	usePopoverFocus(() => props.content);

	return <>{props.children}</>;
};

export const PopoverContent: Component<
	ComponentProps<typeof PopoverPrimitive.Content<"div">>
> = (props): JSX.Element => {
	const rest = omit(props, "class", "children", "ref");
	const side = usePopperSide();
	const [content, setContent] = createSignal<HTMLElement | undefined>(
		undefined,
		{ ownedWrite: true },
	);

	return (
		<PopoverPrimitive.Portal>
			<PopoverPrimitive.Content
				ref={[setContent, props.ref]}
				data-slot="popover-content"
				data-side={side()}
				class={cn(
					"z-50 w-72 origin-(--kb-popover-content-transform-origin) rounded-md border bg-popover p-4 text-popover-foreground shadow-md outline-hidden data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95 data-expanded:animate-in data-expanded:fade-in-0 data-expanded:zoom-in-95",
					props.class,
				)}
				{...rest}
			>
				<PopoverBody content={content()}>{props.children}</PopoverBody>
			</PopoverPrimitive.Content>
		</PopoverPrimitive.Portal>
	);
};
