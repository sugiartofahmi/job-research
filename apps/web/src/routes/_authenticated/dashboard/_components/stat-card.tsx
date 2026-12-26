import { Dynamic, type JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import { CountUp } from "@app/components/motion/count-up";
import { HoverLift } from "@app/components/motion/hover-lift";
import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
} from "@app/components/ui/card";
import { Link, type LinkProps } from "@tanstack/solid-router";
import type { LucideIcon } from "@lucide/solid";

type TStatCardProps = {
	title: string;
	value: number;
	icon: LucideIcon;
	to: LinkProps["to"];
};

export const StatCard: Component<TStatCardProps> = (props): JSX.Element => (
	<HoverLift>
		<Link to={props.to} class="group">
			<Card class="border border-white/[0.08] bg-surface/85 backdrop-blur-xl transition-[border-color,box-shadow] group-hover:border-primary/40 group-hover:shadow-lg group-hover:shadow-primary/5">
				<CardHeader class="flex flex-row items-center justify-between pb-2">
					<CardTitle class="text-sm font-medium text-muted-foreground">
						{props.title}
					</CardTitle>
					<Dynamic
						component={props.icon}
						class="size-4 text-muted-foreground transition-transform duration-300 group-hover:scale-125 group-hover:-rotate-6 group-hover:text-primary"
					/>
				</CardHeader>
				<CardContent>
					<CountUp
						value={props.value}
						class="block text-3xl font-bold tracking-tight tabular-nums"
					/>
				</CardContent>
			</Card>
		</Link>
	</HoverLift>
);
