import { A } from "@mobily/ts-belt";
import { animate } from "motion";
import {
	type Accessor,
	createEffect,
	createMemo,
	createSignal,
	useContext,
} from "solid-js";
import { MotionConfigContext } from "./motion-context.ts";
import { prefersReducedMotion } from "./motion-play.ts";
import { exitOf } from "./motion-registry.ts";

type TOffset = { left: number; top: number };
type TOffsets = ReadonlyMap<HTMLElement, TOffset>;
type TSnapshot = {
	shown: readonly HTMLElement[];
	current: readonly HTMLElement[];
	before: TOffsets;
};

const EMPTY: TSnapshot = { shown: [], current: [], before: new Map() };

const isElement = (node: unknown): node is HTMLElement =>
	node instanceof HTMLElement;

const offsetsOf = (elements: readonly HTMLElement[]): TOffsets =>
	new Map(
		A.map(elements, (element) => [
			element,
			{ left: element.offsetLeft, top: element.offsetTop },
		]),
	);

const keepLeaving = (
	previous: readonly HTMLElement[],
	current: readonly HTMLElement[],
	gone: WeakSet<HTMLElement>,
): readonly HTMLElement[] =>
	A.reduceWithIndex(previous, [...current], (shown, element, index) =>
		current.includes(element) || gone.has(element) || !exitOf(element)
			? shown
			: [...shown.slice(0, index), element, ...shown.slice(index)],
	);

const pin = (element: HTMLElement, offset: TOffset): void => {
	const { offsetWidth, offsetHeight } = element;
	Object.assign(element.style, {
		position: "absolute",
		left: `${offset.left}px`,
		top: `${offset.top}px`,
		width: `${offsetWidth}px`,
		height: `${offsetHeight}px`,
	});
};

export const usePresence = (
	source: Accessor<readonly unknown[]>,
	reflow: Accessor<boolean>,
): Accessor<readonly HTMLElement[]> => {
	const config = useContext(MotionConfigContext);
	const gone = new WeakSet<HTMLElement>();
	const leaving = new WeakSet<HTMLElement>();
	const [version, setVersion] = createSignal(0, { ownedWrite: true });

	const snapshot = createMemo((previous: TSnapshot = EMPTY): TSnapshot => {
		version();
		const current = A.filter(source(), isElement);
		return {
			current,
			shown: keepLeaving(previous.shown, current, gone),
			before: offsetsOf(previous.shown),
		};
	});

	const leave = async (element: HTMLElement): Promise<void> => {
		leaving.add(element);
		await exitOf(element)?.();
		gone.add(element);
		setVersion((previous) => previous + 1);
	};

	const glide = (element: HTMLElement, from: TOffset): void => {
		const x = from.left - element.offsetLeft;
		const y = from.top - element.offsetTop;
		if ((x !== 0 || y !== 0) && !prefersReducedMotion()) {
			animate(element, { x: [x, 0], y: [y, 0] }, config.transition);
		}
	};

	createEffect(
		() => ({ ...snapshot(), reflow: reflow() }),
		(next): void => {
			const exiting = A.filter(
				next.shown,
				(element) => !next.current.includes(element) && !leaving.has(element),
			);
			if (next.reflow) {
				A.forEach(exiting, (element) => {
					const offset = next.before.get(element);
					if (offset !== undefined) {
						pin(element, offset);
					}
				});
				A.forEach(next.current, (element) => {
					const offset = next.before.get(element);
					if (offset !== undefined) {
						glide(element, offset);
					}
				});
			}
			A.forEach(exiting, (element) => void leave(element));
		},
	);

	return () => snapshot().shown;
};
