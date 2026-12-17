import { A, D } from "@mobily/ts-belt";
import { match, P } from "ts-pattern";
import type {
	TMotionKeyframes,
	TMotionProperty,
	TMotionState,
	TMotionTarget,
	TMotionTransition,
	TMotionValue,
	TMotionVariants,
} from "./motion-types.ts";

export type TResolvedTarget = {
	values: TMotionKeyframes;
	transition: TMotionTransition | undefined;
};

type TTransform = { name: string; unit: string };

const OPACITY = "opacity";
const REST_AT_ONE: readonly string[] = [OPACITY, "scale"];

const TRANSFORM: Record<Exclude<TMotionProperty, "opacity">, TTransform> = {
	x: { name: "translateX", unit: "px" },
	y: { name: "translateY", unit: "px" },
	scale: { name: "scale", unit: "" },
	rotate: { name: "rotate", unit: "deg" },
};

const split = (target: TMotionTarget): TResolvedTarget => {
	const { transition, ...values } = target;
	return { values: values as TMotionKeyframes, transition };
};

export const resolveTarget = (
	state: TMotionState | false | undefined,
	variants: TMotionVariants | undefined,
): TResolvedTarget | undefined =>
	match(state)
		.with(P.union(undefined, false), (): undefined => undefined)
		.with(P.string, (label) => {
			const variant = variants?.[label];
			return variant && split(variant);
		})
		.otherwise(split);

const lastOf = (value: TMotionValue | readonly TMotionValue[]): TMotionValue =>
	typeof value === "object" ? (A.last(value) ?? 0) : value;

export const settledValues = (
	values: TMotionKeyframes,
): Record<string, TMotionValue> => D.map(values, lastOf);

export const restValues = (
	gesture: TMotionKeyframes,
	settled: TMotionKeyframes,
): TMotionKeyframes =>
	D.mapWithKey(gesture, (key) =>
		lastOf(settled[key] ?? (REST_AT_ONE.includes(key) ? 1 : 0)),
	);

export const keyframesFrom = (
	from: TMotionKeyframes,
	to: TMotionKeyframes,
): TMotionKeyframes =>
	D.mapWithKey(to, (key, value) => {
		const start = from[key];
		return start === undefined || typeof value === "object"
			? value
			: [lastOf(start), value];
	});

export const onlyOpacity = (values: TMotionKeyframes): TMotionKeyframes =>
	D.selectKeys(values, [OPACITY]) as TMotionKeyframes;

export const applyInstantly = (
	element: HTMLElement,
	values: TMotionKeyframes,
): void => {
	const settled = settledValues(values);
	const transforms = A.filterMap(D.toPairs(TRANSFORM), ([key, transform]) => {
		const value = settled[key];
		return value === undefined
			? undefined
			: `${transform.name}(${typeof value === "number" ? `${value}${transform.unit}` : value})`;
	});

	if (A.isNotEmpty(transforms)) {
		element.style.transform = transforms.join(" ");
	}
	if (settled[OPACITY] !== undefined) {
		element.style.opacity = String(settled[OPACITY]);
	}
};
