import type { JSX } from "@solidjs/web";
import { type Component, Show } from "solid-js";
import { Skeleton } from "../ui/skeleton.tsx";

type TPageHeaderSkeletonProps = {
	breadcrumb?: boolean;
	description?: boolean;
	action?: boolean;
};

export const PageHeaderSkeleton: Component<TPageHeaderSkeletonProps> = (
	props,
): JSX.Element => (
	<div class="flex flex-col gap-6">
		<Show when={props.breadcrumb}>
			<Skeleton class="h-4 w-36" />
		</Show>
		<div class="flex items-start justify-between gap-4">
			<div class="flex w-full flex-col gap-2">
				<Skeleton class="h-7 w-40" />
				<Show when={props.description}>
					<Skeleton class="h-4 w-96 max-w-full" />
				</Show>
			</div>
			<Show when={props.action}>
				<Skeleton class="h-8 w-28 shrink-0" />
			</Show>
		</div>
	</div>
);
