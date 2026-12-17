import type { JSX } from "@solidjs/web";

const INTERACTIVE =
	"a, button, input, select, textarea, label, [role=menuitem], [role=combobox], [role=checkbox]";

const OPEN_KEY = "Enter";

export type TRowOpenProps = {
	class?: string;
	tabindex?: number;
	onClick?: JSX.EventHandler<HTMLTableRowElement, MouseEvent>;
	onKeyDown?: JSX.EventHandler<HTMLTableRowElement, KeyboardEvent>;
};

const hasTextSelection = (): boolean =>
	(window.getSelection()?.toString() ?? "") !== "";

export const isRowOpenClick = (
	row: HTMLElement,
	target: EventTarget | null,
): boolean => {
	const inside = target instanceof Element && row.contains(target);
	const control = inside ? target.closest(INTERACTIVE) : null;
	const onControl = control !== null && row.contains(control);

	return inside && !onControl && !hasTextSelection();
};

export const rowOpenProps = (open: (() => void) | undefined): TRowOpenProps =>
	open === undefined
		? {}
		: {
				class:
					"cursor-pointer focus-visible:bg-muted/50 focus-visible:outline-none",
				tabindex: 0,
				onClick: (event): void =>
					isRowOpenClick(event.currentTarget, event.target)
						? open()
						: undefined,
				onKeyDown: (event): void =>
					event.key === OPEN_KEY && event.target === event.currentTarget
						? open()
						: undefined,
			};
