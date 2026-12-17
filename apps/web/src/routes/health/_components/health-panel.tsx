import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import { HEALTH_MESSAGE } from "@app/messages";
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

const statusClassName = (status: THealthViewStatus): string =>
	match(status)
		.with(HEALTH_VIEW_STATUS.CHECKING, () => "text-muted-foreground")
		.with(HEALTH_VIEW_STATUS.OK, () => "text-emerald-600")
		.with(HEALTH_VIEW_STATUS.DEGRADED, () => "text-red-600")
		.exhaustive();

export const HealthPanel: Component<THealthState> = (props): JSX.Element => (
	<dl class="grid grid-cols-[8rem_1fr] gap-2 text-sm">
		<dt class="text-muted-foreground">{HEALTH_MESSAGE.STATUS}</dt>
		<dd class={statusClassName(props.status)}>{statusLabel(props.status)}</dd>
		<dt class="text-muted-foreground">{HEALTH_MESSAGE.WEB_VERSION}</dt>
		<dd>{props.webVersion}</dd>
		<dt class="text-muted-foreground">{HEALTH_MESSAGE.API_VERSION}</dt>
		<dd>
			<ApiVersionValue status={props.status} version={props.apiVersion} />
		</dd>
	</dl>
);
