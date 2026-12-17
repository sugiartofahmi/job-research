import type { JSX } from "@solidjs/web";
import { type Component, createComponent } from "solid-js";

export type TFlexTemplate<TProps extends object> =
	| Component<TProps>
	| JSX.Element;

const isComponent = <TProps extends object>(
	template: TFlexTemplate<TProps>,
): template is Component<TProps> => typeof template === "function";

export const flexRender = <TProps extends object>(
	template: TFlexTemplate<TProps>,
	props: TProps,
): JSX.Element =>
	isComponent(template) ? createComponent(template, props) : template;
