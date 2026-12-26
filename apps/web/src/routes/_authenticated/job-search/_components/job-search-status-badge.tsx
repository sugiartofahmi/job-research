import { cn } from "@app/components/lib/utils";
import { Badge } from "@app/components/ui/badge";
import { JOB_SEARCH_STATUS, type TJobSearchStatus } from "@app/schemas";
import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import { match } from "ts-pattern";

const JOB_SEARCH_STATUS_LABEL: Record<TJobSearchStatus, string> = {
	[JOB_SEARCH_STATUS.QUEUED]: "Queued",
	[JOB_SEARCH_STATUS.PROCESSING]: "Processing",
	[JOB_SEARCH_STATUS.COMPLETED]: "Completed",
	[JOB_SEARCH_STATUS.FAILED]: "Failed",
};

type TJobSearchStatusBadgeProps = {
	status: TJobSearchStatus;
	class?: string;
};

const statusBadgeStyle = (status: TJobSearchStatus): string =>
	match(status)
		.with(
			JOB_SEARCH_STATUS.QUEUED,
			() => "border-zinc-500/30 bg-zinc-500/10 text-zinc-300",
		)
		.with(
			JOB_SEARCH_STATUS.PROCESSING,
			() => "border-sky-500/30 bg-sky-500/10 text-sky-300",
		)
		.with(
			JOB_SEARCH_STATUS.COMPLETED,
			() => "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
		)
		.with(
			JOB_SEARCH_STATUS.FAILED,
			() => "border-rose-500/30 bg-rose-500/10 text-rose-300",
		)
		.exhaustive();

const statusDotStyle = (status: TJobSearchStatus): string =>
	match(status)
		.with(JOB_SEARCH_STATUS.QUEUED, () => "bg-zinc-400")
		.with(JOB_SEARCH_STATUS.PROCESSING, () => "bg-sky-400 animate-pulse")
		.with(JOB_SEARCH_STATUS.COMPLETED, () => "bg-emerald-400")
		.with(JOB_SEARCH_STATUS.FAILED, () => "bg-rose-400")
		.exhaustive();

export const JobSearchStatusBadge: Component<TJobSearchStatusBadgeProps> = (
	props,
): JSX.Element => {
	const badgeClass = (): string => {
		const variantClass = statusBadgeStyle(props.status);
		return cn("gap-1.5 font-normal", variantClass, props.class);
	};

	const dotClass = (): string => {
		const dotStyle = statusDotStyle(props.status);
		return cn("size-1.5 rounded-full", dotStyle);
	};

	return (
		<Badge variant="outline" class={badgeClass()}>
			<span class={dotClass()} />
			{JOB_SEARCH_STATUS_LABEL[props.status]}
		</Badge>
	);
};
