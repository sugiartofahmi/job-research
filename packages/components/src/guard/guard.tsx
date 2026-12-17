import type { TPermission } from "@app/permissions";
import type { JSX } from "@solidjs/web";
import { type Component, Show } from "solid-js";
import { match } from "ts-pattern";
import { usePermissions } from "./use-permissions.ts";

export const GUARD_MODE = {
	ALL: "all",
	ANY: "any",
} as const;

export type TGuardMode = (typeof GUARD_MODE)[keyof typeof GUARD_MODE];

type TGuardProps = {
	permissions: readonly TPermission[];
	mode?: TGuardMode;
	fallback?: JSX.Element;
	children: JSX.Element;
};

export const Guard: Component<TGuardProps> = (props): JSX.Element => {
	const granted = usePermissions();

	const allowed = (): boolean =>
		match(props.mode ?? GUARD_MODE.ALL)
			.with(GUARD_MODE.ALL, () => granted.canAll(props.permissions))
			.with(GUARD_MODE.ANY, () => granted.canAny(props.permissions))
			.exhaustive();

	return (
		<Show when={allowed()} fallback={props.fallback}>
			{props.children}
		</Show>
	);
};
