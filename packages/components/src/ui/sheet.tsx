import * as SheetPrimitive from "@kobalte/core/dialog";
import { XIcon } from "@lucide/solid";
import type { ComponentProps, JSX, ValidComponent } from "@solidjs/web";
import { cva, type VariantProps } from "class-variance-authority";
import { type Component, omit, Show } from "solid-js";
import { UI_MESSAGE } from "../lib/messages.ts";
import type { TPolymorphicProps, TStyledProps } from "../lib/polymorphic.ts";
import { cn } from "../lib/utils.ts";

const sheetVariants = cva(
	"fixed z-50 flex flex-col gap-4 bg-background shadow-lg transition ease-in-out data-closed:animate-out data-closed:duration-300 data-expanded:animate-in data-expanded:duration-500",
	{
		variants: {
			side: {
				right:
					"inset-y-0 right-0 h-full w-3/4 border-l data-closed:slide-out-to-right data-expanded:slide-in-from-right sm:max-w-sm",
				left: "inset-y-0 left-0 h-full w-3/4 border-r data-closed:slide-out-to-left data-expanded:slide-in-from-left sm:max-w-sm",
				top: "inset-x-0 top-0 h-auto border-b data-closed:slide-out-to-top data-expanded:slide-in-from-top",
				bottom:
					"inset-x-0 bottom-0 h-auto border-t data-closed:slide-out-to-bottom data-expanded:slide-in-from-bottom",
			},
		},
		defaultVariants: {
			side: "right",
		},
	},
);

const Sheet: Component<SheetPrimitive.DialogRootProps> = (
	props,
): JSX.Element => <SheetPrimitive.Root {...props} />;

const SheetTrigger = <TElement extends ValidComponent = "button">(
	props: TPolymorphicProps<TElement>,
): JSX.Element => (
	<SheetPrimitive.Trigger
		data-slot="sheet-trigger"
		{...(props as TStyledProps)}
	/>
);

const SheetClose = <TElement extends ValidComponent = "button">(
	props: TPolymorphicProps<TElement>,
): JSX.Element => (
	<SheetPrimitive.CloseButton
		data-slot="sheet-close"
		aria-label={UI_MESSAGE.CLOSE}
		{...(props as TStyledProps)}
	/>
);

type TSheetContentProps = ComponentProps<typeof SheetPrimitive.Content<"div">> &
	VariantProps<typeof sheetVariants> & {
		showCloseButton?: boolean;
	};

const SheetContent: Component<TSheetContentProps> = (props): JSX.Element => {
	const rest = omit(props, "class", "children", "side", "showCloseButton");

	return (
		<SheetPrimitive.Portal>
			<SheetPrimitive.Overlay
				data-slot="sheet-overlay"
				class="fixed inset-0 z-50 bg-black/50 data-closed:animate-out data-closed:fade-out-0 data-expanded:animate-in data-expanded:fade-in-0"
			/>
			<SheetPrimitive.Content
				data-slot="sheet-content"
				class={cn(sheetVariants({ side: props.side }), props.class)}
				{...rest}
			>
				{props.children}
				<Show when={props.showCloseButton !== false}>
					<SheetClose class="absolute top-4 right-4 rounded-md opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:outline-hidden disabled:pointer-events-none">
						<XIcon class="size-4" />
					</SheetClose>
				</Show>
			</SheetPrimitive.Content>
		</SheetPrimitive.Portal>
	);
};

const SheetHeader: Component<ComponentProps<"div">> = (props): JSX.Element => {
	const rest = omit(props, "class");

	return (
		<div
			data-slot="sheet-header"
			class={cn("flex flex-col gap-1.5 p-4", props.class)}
			{...rest}
		/>
	);
};

const SheetFooter: Component<ComponentProps<"div">> = (props): JSX.Element => {
	const rest = omit(props, "class");

	return (
		<div
			data-slot="sheet-footer"
			class={cn("mt-auto flex flex-col gap-2 p-4", props.class)}
			{...rest}
		/>
	);
};

const SheetTitle: Component<
	ComponentProps<typeof SheetPrimitive.Title<"h2">>
> = (props): JSX.Element => {
	const rest = omit(props, "class");

	return (
		<SheetPrimitive.Title
			data-slot="sheet-title"
			class={cn("font-semibold text-foreground", props.class)}
			{...rest}
		/>
	);
};

const SheetDescription: Component<
	ComponentProps<typeof SheetPrimitive.Description<"p">>
> = (props): JSX.Element => {
	const rest = omit(props, "class");

	return (
		<SheetPrimitive.Description
			data-slot="sheet-description"
			class={cn("text-sm text-muted-foreground", props.class)}
			{...rest}
		/>
	);
};

export {
	Sheet,
	SheetClose,
	SheetContent,
	SheetDescription,
	SheetFooter,
	SheetHeader,
	SheetTitle,
	SheetTrigger,
};
