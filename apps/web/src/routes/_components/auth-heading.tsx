import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";

type TAuthHeadingProps = {
	title: string;
	description: string;
};

export const AuthHeading: Component<TAuthHeadingProps> = (
	props,
): JSX.Element => (
	<div class="flex flex-col items-center gap-2 text-center">
		<h1 class="text-2xl font-bold">{props.title}</h1>
		<p class="text-sm text-balance text-muted-foreground">
			{props.description}
		</p>
	</div>
);
