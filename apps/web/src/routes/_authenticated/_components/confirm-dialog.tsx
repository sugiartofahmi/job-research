import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@app/components/ui/alert-dialog";
import { APP_MESSAGE } from "@app/messages";

type TConfirmDialogProps = {
	open: boolean;
	title: string;
	description: string;
	onOpenChange: (open: boolean) => void;
	onConfirm: () => void;
	confirmLabel?: string;
	destructive?: boolean;
};

export const ConfirmDialog: Component<TConfirmDialogProps> = (
	props,
): JSX.Element => {
	return (
		<AlertDialog open={props.open} onOpenChange={props.onOpenChange}>
			<AlertDialogContent>
				<AlertDialogHeader>
					<AlertDialogTitle>{props.title}</AlertDialogTitle>
					<AlertDialogDescription>{props.description}</AlertDialogDescription>
				</AlertDialogHeader>
				<AlertDialogFooter>
					<AlertDialogCancel>{APP_MESSAGE.CANCEL}</AlertDialogCancel>
					<AlertDialogAction
						variant={props.destructive ? "destructive" : "default"}
						onClick={() => props.onConfirm()}
					>
						{props.confirmLabel ?? APP_MESSAGE.CONFIRM}
					</AlertDialogAction>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
};
