import { type Accessor, createSignal } from "solid-js";
import { match, P } from "ts-pattern";
import type { TNavItem } from "#/routes/_authenticated/_constants/nav.ts";

type TNavTarget = TNavItem["to"];

type TNavHoverState = {
	target: TNavTarget | null;
	visible: boolean;
};

export type TNavHover = {
	target: Accessor<TNavTarget | null>;
	visible: Accessor<boolean>;
	onEnter: (target: TNavTarget) => void;
	onLeave: () => void;
	onFocusLeave: (list: HTMLElement, next: EventTarget | null) => void;
};

const HIDDEN: TNavHoverState = { target: null, visible: false };

const staysInside = (list: HTMLElement, next: EventTarget | null): boolean =>
	match(next)
		.with(P.instanceOf(Node), (node): boolean => list.contains(node))
		.otherwise((): boolean => false);

export const useNavHover = (): TNavHover => {
	const [state, setState] = createSignal<TNavHoverState>(HIDDEN);

	return {
		target: (): TNavTarget | null => state().target,
		visible: (): boolean => state().visible,
		onEnter: (target): void => {
			setState({ target, visible: true });
		},
		onLeave: (): void => {
			setState((current) => ({ target: current.target, visible: false }));
		},
		onFocusLeave: (list, next): void => {
			setState((current) => ({
				target: current.target,
				visible: current.visible && staysInside(list, next),
			}));
		},
	};
};
