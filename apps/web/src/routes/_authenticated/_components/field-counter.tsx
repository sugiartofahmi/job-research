import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";

type TFieldCounterProps = {
	length: number;
	max: number;
};

export const FieldCounter: Component<TFieldCounterProps> = (
	props,
): JSX.Element => (
	<span
		class="text-xs tabular-nums text-muted-foreground data-[over=true]:text-destructive"
		data-over={props.length > props.max ? "true" : "false"}
	>
		{props.length.toLocaleString()}/{props.max.toLocaleString()}
	</span>
);
