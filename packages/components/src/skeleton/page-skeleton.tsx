import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";

type TPageSkeletonProps = {
	label: string;
	children: JSX.Element;
};

export const PageSkeleton: Component<TPageSkeletonProps> = (
	props,
): JSX.Element => (
	<output
		aria-label={props.label}
		aria-busy="true"
		class="flex w-full flex-col gap-6 animate-in fade-in-0 duration-300 motion-reduce:animate-none"
	>
		{props.children}
	</output>
);
