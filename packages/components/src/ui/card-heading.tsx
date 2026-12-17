import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import { cn } from "../lib/utils.ts";
import { CardTitle } from "./card.tsx";
import { InfoTooltip } from "./info-tooltip.tsx";

type TCardHeadingProps = {
	info?: JSX.Element;
	class?: string;
	children: JSX.Element;
};

export const CardHeading: Component<TCardHeadingProps> = (
	props,
): JSX.Element => (
	<CardTitle class={cn("flex items-center gap-2", props.class)}>
		{props.children}
		{props.info !== undefined && <InfoTooltip content={props.info} />}
	</CardTitle>
);
