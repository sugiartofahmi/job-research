import type { JSX } from "@solidjs/web";
import { type Component, Repeat } from "solid-js";
import { cn } from "../lib/utils.ts";
import { Skeleton } from "../ui/skeleton.tsx";

type TCardSkeletonProps = {
	class?: string;
};

type TCardGridSkeletonProps = {
	count: number;
	class?: string;
	cardClass?: string;
};

export const CardSkeleton: Component<TCardSkeletonProps> = (
	props,
): JSX.Element => <Skeleton class={cn("h-[106px] rounded-xl", props.class)} />;

export const CardGridSkeleton: Component<TCardGridSkeletonProps> = (
	props,
): JSX.Element => (
	<div class={cn("grid gap-4 sm:grid-cols-2 lg:grid-cols-3", props.class)}>
		<Repeat count={props.count}>
			{(): JSX.Element => <CardSkeleton class={props.cardClass} />}
		</Repeat>
	</div>
);
