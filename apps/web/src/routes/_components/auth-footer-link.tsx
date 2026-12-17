import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import { Link, type LinkProps } from "@tanstack/solid-router";

type TAuthFooterLinkProps = {
	prompt?: string;
	label: string;
	to: LinkProps["to"];
};

export const AuthFooterLink: Component<TAuthFooterLinkProps> = (
	props,
): JSX.Element => (
	<p class="text-center text-sm text-muted-foreground">
		{props.prompt}{" "}
		<Link
			to={props.to}
			class="font-medium text-foreground underline-offset-4 hover:underline"
		>
			{props.label}
		</Link>
	</p>
);
