import { match, P } from "ts-pattern";

const DIALOG_SELECTOR = "[role=dialog], [role=alertdialog]";

const focusedInDialog = (): HTMLElement | null =>
	match(document.activeElement)
		.with(P.instanceOf(HTMLElement), (focused): HTMLElement | null =>
			focused.closest(DIALOG_SELECTOR) === null ? null : focused,
		)
		.otherwise((): null => null);

export const dialogFocusKeep = (): void => {
	const focused = focusedInDialog();
	queueMicrotask((): void => focused?.focus({ preventScroll: true }));
};
