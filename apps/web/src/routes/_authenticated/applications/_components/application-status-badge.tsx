import { cn } from "@app/components/lib/utils";
import { Badge } from "@app/components/ui/badge";
import { APPLICATION_STATUS, type TApplicationStatus } from "@app/schemas";
import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import { match } from "ts-pattern";
import { APPLICATION_STATUS_LABEL } from "#/routes/_authenticated/applications/_constants/application-constants.ts";

type TApplicationStatusBadgeProps = {
	status: TApplicationStatus;
	class?: string;
};

const statusBadgeStyle = (status: TApplicationStatus): string =>
	match(status)
		.with(
			APPLICATION_STATUS.QUEUED,
			() => "border-zinc-500/30 bg-zinc-500/10 text-zinc-300",
		)
		.with(
			APPLICATION_STATUS.PROCESSING,
			() => "border-sky-500/30 bg-sky-500/10 text-sky-300",
		)
		.with(
			APPLICATION_STATUS.READY,
			() => "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
		)
		.with(
			APPLICATION_STATUS.FAILED,
			() => "border-rose-500/30 bg-rose-500/10 text-rose-300",
		)
		.with(
			APPLICATION_STATUS.APPLIED,
			() => "border-indigo-500/30 bg-indigo-500/10 text-indigo-300",
		)
		.with(
			APPLICATION_STATUS.SCREENING,
			() => "border-amber-500/30 bg-amber-500/10 text-amber-300",
		)
		.with(
			APPLICATION_STATUS.INTERVIEW,
			() => "border-purple-500/30 bg-purple-500/10 text-purple-300",
		)
		.with(
			APPLICATION_STATUS.OFFER,
			() => "border-green-500/30 bg-green-500/10 text-green-300",
		)
		.with(
			APPLICATION_STATUS.REJECTED,
			() => "border-red-500/30 bg-red-500/10 text-red-300",
		)
		.with(
			APPLICATION_STATUS.GHOSTED,
			() => "border-border bg-muted/40 text-muted-foreground",
		)
		.exhaustive();

const statusDotStyle = (status: TApplicationStatus): string =>
	match(status)
		.with(APPLICATION_STATUS.QUEUED, () => "bg-zinc-400")
		.with(APPLICATION_STATUS.PROCESSING, () => "bg-sky-400 animate-pulse")
		.with(APPLICATION_STATUS.READY, () => "bg-emerald-400")
		.with(APPLICATION_STATUS.FAILED, () => "bg-rose-400")
		.with(APPLICATION_STATUS.APPLIED, () => "bg-indigo-400")
		.with(APPLICATION_STATUS.SCREENING, () => "bg-amber-400")
		.with(APPLICATION_STATUS.INTERVIEW, () => "bg-purple-400")
		.with(APPLICATION_STATUS.OFFER, () => "bg-green-400")
		.with(APPLICATION_STATUS.REJECTED, () => "bg-red-400")
		.with(APPLICATION_STATUS.GHOSTED, () => "bg-muted-foreground")
		.exhaustive();

export const ApplicationStatusBadge: Component<TApplicationStatusBadgeProps> = (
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
			{APPLICATION_STATUS_LABEL[props.status]}
		</Badge>
	);
};
