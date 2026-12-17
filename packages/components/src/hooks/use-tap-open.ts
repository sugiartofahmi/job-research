import { type Accessor, createSignal } from "solid-js";

export type TTapOpen = {
	open: Accessor<boolean>;
	onOpenChange: (open: boolean) => void;
	onClick: () => void;
};

export const useTapOpen = (): TTapOpen => {
	const [open, setOpen] = createSignal(false);

	return {
		open,
		onOpenChange: (next: boolean): void => {
			setOpen(next);
		},
		onClick: (): void => {
			queueMicrotask((): void => {
				setOpen(true);
			});
		},
	};
};
