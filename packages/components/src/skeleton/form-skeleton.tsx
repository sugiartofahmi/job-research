import type { JSX } from "@solidjs/web";
import { type Component, Repeat, Show } from "solid-js";
import { cn } from "../lib/utils.ts";
import { Skeleton } from "../ui/skeleton.tsx";

const FORM_SKELETON_DEFAULT = {
	FIELDS: 2,
} as const;

type TFieldSkeletonProps = {
	tall?: boolean;
};

type TFormSkeletonProps = {
	fields?: number;
	twoColumn?: boolean;
	textArea?: boolean;
	footer?: boolean;
};

const FieldSkeleton: Component<TFieldSkeletonProps> = (props): JSX.Element => (
	<div class="flex flex-col gap-2">
		<Skeleton class="h-4 w-24" />
		<Skeleton class={cn("w-full", props.tall ? "h-40" : "h-9")} />
	</div>
);

export const FormSkeleton: Component<TFormSkeletonProps> = (
	props,
): JSX.Element => (
	<div class="flex flex-col gap-6 rounded-xl border bg-card py-6 shadow-sm">
		<div class="flex flex-col gap-2 px-6">
			<Skeleton class="h-5 w-36" />
		</div>
		<div class={cn("grid gap-6 px-6", props.twoColumn && "sm:grid-cols-2")}>
			<Repeat count={props.fields ?? FORM_SKELETON_DEFAULT.FIELDS}>
				{(): JSX.Element => <FieldSkeleton />}
			</Repeat>
			<Show when={props.textArea}>
				<div class="sm:col-span-full">
					<FieldSkeleton tall />
				</div>
			</Show>
		</div>
		<Show when={props.footer !== false}>
			<div class="flex justify-end gap-2 border-t px-6 pt-6">
				<Skeleton class="h-9 w-20" />
				<Skeleton class="h-9 w-28" />
			</div>
		</Show>
	</div>
);
