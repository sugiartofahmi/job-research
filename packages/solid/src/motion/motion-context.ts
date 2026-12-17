import { type Accessor, createContext } from "solid-js";
import type { TMotionTransition } from "./motion-types.ts";

export type TMotionConfig = {
	transition?: TMotionTransition;
};

export type TVariantScope = {
	initial: Accessor<string | false | undefined>;
	animate: Accessor<string | undefined>;
	join: () => number;
	delayOf: (index: number) => number;
};

export type TPresenceScope = {
	skipsInitial: () => boolean;
};

export const MotionConfigContext = createContext<TMotionConfig>({});
export const VariantContext = createContext<TVariantScope | null>(null);
export const PresenceContext = createContext<TPresenceScope | null>(null);
