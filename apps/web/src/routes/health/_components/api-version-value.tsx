import type { JSX } from "@solidjs/web";
import { type Component, Show } from "solid-js";
import { Skeleton } from "@app/components/ui/skeleton";
import { HEALTH_MESSAGE } from "@app/messages";
import {
	HEALTH_VIEW_STATUS,
	type THealthViewStatus,
} from "#/routes/health/_constants/status.ts";

type TApiVersionValueProps = {
	status: THealthViewStatus;
	version: string | null;
};

export const ApiVersionValue: Component<TApiVersionValueProps> = (
	props,
): JSX.Element => (
	<Show
		when={props.status !== HEALTH_VIEW_STATUS.CHECKING}
		fallback={<Skeleton class="inline-block h-4 w-16 align-middle" />}
	>
		{props.version ?? HEALTH_MESSAGE.VERSION_UNKNOWN}
	</Show>
);
