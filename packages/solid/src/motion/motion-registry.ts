import { animate } from "motion";
import { prefersReducedMotion } from "./motion-play.ts";
import type { TMotionTransition } from "./motion-types.ts";

type TExit = () => Promise<void>;

const exits = new WeakMap<Element, TExit>();
const released = new Map<string, DOMRect>();

export const exitRegister = (element: Element, exit: TExit): void => {
	exits.set(element, exit);
};

export const exitOf = (element: Element): TExit | undefined =>
	exits.get(element);

export const layoutRelease = (id: string, element: HTMLElement): void => {
	const rect = element.getBoundingClientRect();
	released.set(id, rect);
	requestAnimationFrame((): void => {
		if (released.get(id) === rect) {
			released.delete(id);
		}
	});
};

export const layoutClaim = (
	id: string,
	element: HTMLElement,
	transition: TMotionTransition,
): void => {
	const from = released.get(id);
	const to = element.getBoundingClientRect();
	released.delete(id);

	if (from === undefined || to.width === 0 || prefersReducedMotion()) {
		return;
	}

	element.style.transformOrigin = "0 0";
	animate(
		element,
		{
			x: [from.left - to.left, 0],
			y: [from.top - to.top, 0],
			scaleX: [from.width / to.width, 1],
			scaleY: [from.height / to.height, 1],
		},
		transition,
	);
};
