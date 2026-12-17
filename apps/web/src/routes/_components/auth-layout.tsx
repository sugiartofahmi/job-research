import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import { FadeIn } from "@app/components/motion/fade-in";
import { APP_MESSAGE } from "@app/messages";
import { Link } from "@tanstack/solid-router";
import { BrandMark } from "#/routes/_components/brand-mark.tsx";
import { AuthShowcase } from "#/routes/_components/auth-showcase.tsx";

type TAuthLayoutProps = {
	children: JSX.Element;
};

export const AuthLayout: Component<TAuthLayoutProps> = (props): JSX.Element => (
	<div class="grid min-h-svh lg:grid-cols-2">
		<div class="flex flex-col gap-4 p-6 md:p-10">
			<FadeIn class="flex justify-center gap-2 md:justify-start">
				<Link to="/" class="group flex items-center gap-2 font-medium">
					<BrandMark class="size-6 transition-transform duration-300 group-hover:rotate-12" />
					{APP_MESSAGE.NAME}
				</Link>
			</FadeIn>
			<div class="flex flex-1 items-center justify-center">
				<div class="w-full max-w-xs">{props.children}</div>
			</div>
		</div>
		<AuthShowcase />
	</div>
);
