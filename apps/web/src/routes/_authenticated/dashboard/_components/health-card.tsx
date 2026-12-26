import type { JSX } from "@solidjs/web";
import { type Component, Show } from "solid-js";
import { Badge } from "@app/components/ui/badge";
import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
} from "@app/components/ui/card";
import { DASHBOARD_MESSAGE, HEALTH_MESSAGE } from "@app/messages";
import { MOTION_PULSE } from "@app/components/motion/motion-tokens";
import { motion } from "@app/solid/motion";
import { match } from "ts-pattern";
import { ApiVersionValue } from "#/routes/health/_components/api-version-value.tsx";
import {
	HEALTH_VIEW_STATUS,
	type THealthViewStatus,
} from "#/routes/health/_constants/status.ts";
import type { THealthState } from "#/routes/health/_hooks/use-health.ts";

const statusLabel = (status: THealthViewStatus): string =>
	match(status)
		.with(HEALTH_VIEW_STATUS.CHECKING, () => HEALTH_MESSAGE.STATUS_CHECKING)
		.with(HEALTH_VIEW_STATUS.OK, () => HEALTH_MESSAGE.STATUS_OK)
		.with(HEALTH_VIEW_STATUS.DEGRADED, () => HEALTH_MESSAGE.STATUS_DEGRADED)
		.exhaustive();

const statusVariant = (status: THealthViewStatus): "default" | "outline" =>
	match(status)
		.with(HEALTH_VIEW_STATUS.OK, (): "default" => "default")
		.otherwise((): "outline" => "outline");

const statusDotClass = (status: THealthViewStatus): string =>
	match(status)
		.with(HEALTH_VIEW_STATUS.CHECKING, () => "bg-muted-foreground")
		.with(HEALTH_VIEW_STATUS.OK, () => "bg-emerald-500")
		.with(HEALTH_VIEW_STATUS.DEGRADED, () => "bg-red-500")
		.exhaustive();

type THealthCardProps = {
	health: THealthState;
};

export const HealthCard: Component<THealthCardProps> = (props): JSX.Element => (
	<Card class="border border-white/[0.08] bg-surface/85 backdrop-blur-xl">
		<CardHeader class="flex flex-row items-center justify-between pb-2">
			<CardTitle class="text-sm font-medium text-muted-foreground">
				{DASHBOARD_MESSAGE.SYSTEM_HEALTH}
			</CardTitle>
			<Badge variant={statusVariant(props.health.status)}>
				<span class="relative mr-1.5 inline-flex size-2">
					<Show when={props.health.status === HEALTH_VIEW_STATUS.OK}>
						<motion.span
							class={`absolute inset-0 rounded-full ${statusDotClass(props.health.status)}`}
							animate={{ scale: [1, 2.4], opacity: [0.7, 0] }}
							transition={MOTION_PULSE}
						/>
					</Show>
					<span
						class={`relative inline-block size-2 rounded-full ${statusDotClass(props.health.status)}`}
					/>
				</span>
				{statusLabel(props.health.status)}
			</Badge>
		</CardHeader>
		<CardContent>
			<dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
				<dt class="text-muted-foreground">{HEALTH_MESSAGE.WEB_VERSION}</dt>
				<dd class="font-mono text-xs">{props.health.webVersion}</dd>
				<dt class="text-muted-foreground">{HEALTH_MESSAGE.API_VERSION}</dt>
				<dd class="font-mono text-xs">
					<ApiVersionValue
						status={props.health.status}
						version={props.health.apiVersion}
					/>
				</dd>
			</dl>
		</CardContent>
	</Card>
);
