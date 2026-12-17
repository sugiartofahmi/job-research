import { onSettled } from "solid-js";

export const useFocusOnMount = (): ((element: HTMLElement) => void) => {
	let target: HTMLElement | undefined;

	onSettled((): void => target?.focus());

	return (element): void => {
		target = element;
	};
};
