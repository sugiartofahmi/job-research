import { Dynamic, type JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import { Stagger, StaggerItem } from "@app/components/motion/stagger";
import { Button } from "@app/components/ui/button";
import { Link, type LinkProps } from "@tanstack/solid-router";
import type { LucideIcon } from "@lucide/solid";
import { cn } from "@app/components/lib/utils";
import { AuthHeading } from "#/routes/_components/auth-heading.tsx";

type TVerifyEmailResultProps = {
	icon: LucideIcon;
	tone: string;
	title: string;
	description: string;
	actionLabel: string;
	actionTo: LinkProps["to"];
};

export const VerifyEmailResult: Component<TVerifyEmailResultProps> = (
	props,
): JSX.Element => (
	<Stagger class="flex flex-col items-center gap-6 text-center">
		<StaggerItem>
			<div
				class={cn(
					"flex size-12 items-center justify-center rounded-full",
					props.tone,
				)}
			>
				<Dynamic component={props.icon} class="size-6" />
			</div>
		</StaggerItem>
		<StaggerItem>
			<AuthHeading title={props.title} description={props.description} />
		</StaggerItem>
		<StaggerItem class="w-full">
			<Button as={Link} to={props.actionTo} class="w-full">
				{props.actionLabel}
			</Button>
		</StaggerItem>
	</Stagger>
);
