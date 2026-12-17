import * as AlertDialogPrimitive from "@kobalte/core/alert-dialog";
import { useDialogContext } from "@kobalte/core/dialog";
import type { ComponentProps, JSX, ValidComponent } from "@solidjs/web";
import { type Component, omit } from "solid-js";
import type { TPolymorphicProps, TStyledProps } from "../lib/polymorphic.ts";
import { cn } from "../lib/utils.ts";
import { Button } from "./button.tsx";

const staysOpen = (event: Event): void => event.preventDefault();

const AlertDialog: Component<AlertDialogPrimitive.AlertDialogRootProps> = (
	props,
): JSX.Element => <AlertDialogPrimitive.Root {...props} />;

const AlertDialogTrigger = <TElement extends ValidComponent = "button">(
	props: TPolymorphicProps<TElement>,
): JSX.Element => (
	<AlertDialogPrimitive.Trigger
		data-slot="alert-dialog-trigger"
		{...(props as TStyledProps)}
	/>
);

const AlertDialogPortal: Component<
	ComponentProps<typeof AlertDialogPrimitive.Portal>
> = (props): JSX.Element => <AlertDialogPrimitive.Portal {...props} />;

const AlertDialogOverlay: Component<
	ComponentProps<typeof AlertDialogPrimitive.Overlay<"div">>
> = (props): JSX.Element => {
	const rest = omit(props, "class");

	return (
		<AlertDialogPrimitive.Overlay
			data-slot="alert-dialog-overlay"
			class={cn(
				"fixed inset-0 z-50 bg-black/50 data-closed:animate-out data-closed:fade-out-0 data-expanded:animate-in data-expanded:fade-in-0",
				props.class,
			)}
			{...rest}
		/>
	);
};

const AlertDialogContent: Component<
	ComponentProps<typeof AlertDialogPrimitive.Content<"div">>
> = (props): JSX.Element => {
	const rest = omit(props, "class");

	return (
		<AlertDialogPortal>
			<AlertDialogOverlay />
			<AlertDialogPrimitive.Content
				data-slot="alert-dialog-content"
				onInteractOutside={staysOpen}
				class={cn(
					"fixed top-[50%] left-[50%] z-50 grid w-full max-w-[calc(100%-2rem)] translate-x-[-50%] translate-y-[-50%] gap-4 rounded-xl border bg-background p-6 shadow-lg duration-200 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95 data-expanded:animate-in data-expanded:fade-in-0 data-expanded:zoom-in-95 sm:max-w-lg",
					props.class,
				)}
				{...rest}
			/>
		</AlertDialogPortal>
	);
};

const AlertDialogHeader: Component<ComponentProps<"div">> = (
	props,
): JSX.Element => {
	const rest = omit(props, "class");

	return (
		<div
			data-slot="alert-dialog-header"
			class={cn("flex flex-col gap-2 text-center sm:text-left", props.class)}
			{...rest}
		/>
	);
};

const AlertDialogFooter: Component<ComponentProps<"div">> = (
	props,
): JSX.Element => {
	const rest = omit(props, "class");

	return (
		<div
			data-slot="alert-dialog-footer"
			class={cn(
				"flex flex-col-reverse gap-2 sm:flex-row sm:justify-end",
				props.class,
			)}
			{...rest}
		/>
	);
};

const AlertDialogTitle: Component<
	ComponentProps<typeof AlertDialogPrimitive.Title<"h2">>
> = (props): JSX.Element => {
	const rest = omit(props, "class");

	return (
		<AlertDialogPrimitive.Title
			data-slot="alert-dialog-title"
			class={cn("text-lg font-semibold", props.class)}
			{...rest}
		/>
	);
};

const AlertDialogDescription: Component<
	ComponentProps<typeof AlertDialogPrimitive.Description<"p">>
> = (props): JSX.Element => {
	const rest = omit(props, "class");

	return (
		<AlertDialogPrimitive.Description
			data-slot="alert-dialog-description"
			class={cn("text-sm text-muted-foreground", props.class)}
			{...rest}
		/>
	);
};

type TAlertDialogActionProps = Omit<
	ComponentProps<typeof Button<"button">>,
	"onClick"
> & {
	onClick?: () => void;
};

const AlertDialogAction: Component<TAlertDialogActionProps> = (
	props,
): JSX.Element => {
	const rest = omit(props, "onClick");
	const dialog = useDialogContext();

	return (
		<Button
			type="button"
			onClick={(): void => {
				props.onClick?.();
				dialog.close();
			}}
			{...rest}
		/>
	);
};

const AlertDialogCancel: Component<TAlertDialogActionProps> = (
	props,
): JSX.Element => <AlertDialogAction variant="outline" {...props} />;

export {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogOverlay,
	AlertDialogPortal,
	AlertDialogTitle,
	AlertDialogTrigger,
};
