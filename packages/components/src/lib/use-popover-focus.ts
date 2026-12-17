import { usePopoverContext } from "@kobalte/core/popover";
import { type Accessor, onSettled } from "solid-js";

const TABBABLE =
	"a[href], button:not(:disabled), input:not(:disabled):not([type=hidden]), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex='-1'])";

const focusQuietly = (element: HTMLElement | null | undefined): void =>
	element?.focus({ preventScroll: true });

export const usePopoverFocus = (
	content: Accessor<HTMLElement | undefined>,
): void => {
	const popover = usePopoverContext();

	const focusWithin = (): boolean =>
		content()?.contains(document.activeElement) === true;

	const focusFree = (): boolean =>
		focusWithin() || document.activeElement === document.body;

	onSettled((): (() => void) => {
		if (!focusWithin()) {
			focusQuietly(
				content()?.querySelector<HTMLElement>(TABBABLE) ?? content(),
			);
		}

		return (): void =>
			focusFree() ? focusQuietly(popover.triggerRef()) : undefined;
	});
};
