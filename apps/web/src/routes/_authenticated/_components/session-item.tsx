import { Dynamic, type JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import { formatDateTime } from "@app/format";
import { AUTH_MESSAGE } from "@app/messages";
import { Monitor, Smartphone } from "@lucide/solid";
import { DEVICE_KIND, deviceKindOf } from "#/libs/auth/device.ts";

type TSessionItemProps = {
	userAgent: string | null;
	ipAddress: string | null;
	createdAt: Date | string;
	updatedAt: Date | string;
	badge?: JSX.Element;
	action?: JSX.Element;
};

export const SessionItem: Component<TSessionItemProps> = (
	props,
): JSX.Element => {
	const mobile = (): boolean =>
		deviceKindOf(props.userAgent) === DEVICE_KIND.MOBILE;

	return (
		<li class="flex items-center gap-4 py-3">
			<div class="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
				<Dynamic component={mobile() ? Smartphone : Monitor} class="size-4" />
			</div>
			<div class="flex min-w-0 flex-1 flex-col gap-0.5">
				<div class="flex items-center gap-2">
					<span
						class="truncate text-sm font-medium"
						title={props.userAgent ?? undefined}
					>
						{mobile()
							? AUTH_MESSAGE.SESSION_MOBILE
							: AUTH_MESSAGE.SESSION_DESKTOP}
					</span>
					{props.badge}
				</div>
				<span class="truncate text-xs text-muted-foreground">
					{props.ipAddress ?? AUTH_MESSAGE.SESSION_ADDRESS_UNKNOWN}
					{" · "}
					{AUTH_MESSAGE.SESSION_SIGNED_IN} {formatDateTime(props.createdAt)}
					{" · "}
					{AUTH_MESSAGE.SESSION_LAST_ACTIVE} {formatDateTime(props.updatedAt)}
				</span>
			</div>
			{props.action}
		</li>
	);
};
