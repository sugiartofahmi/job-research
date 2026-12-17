import type { JSX } from "@solidjs/web";
import { type Component, Show } from "solid-js";
import { Badge } from "@app/components/ui/badge";
import { Button } from "@app/components/ui/button";
import { AUTH_MESSAGE } from "@app/messages";
import { SessionItem } from "#/routes/_authenticated/_components/session-item.tsx";
import type { TOwnSession } from "#/routes/_authenticated/account/_hooks/use-own-sessions.ts";

type TSessionRowProps = {
	session: TOwnSession;
	disabled: boolean;
	pending: boolean;
	onRevoke: (token: string) => void;
};

export const SessionRow: Component<TSessionRowProps> = (props): JSX.Element => (
	<SessionItem
		userAgent={props.session.userAgent}
		ipAddress={props.session.ipAddress}
		createdAt={props.session.createdAt}
		updatedAt={props.session.updatedAt}
		badge={
			<Show when={props.session.current}>
				<Badge variant="outline">{AUTH_MESSAGE.SESSION_THIS_DEVICE}</Badge>
			</Show>
		}
		action={
			<Show when={!props.session.current}>
				<Button
					variant="ghost"
					size="sm"
					disabled={props.disabled}
					pending={props.pending}
					onClick={() => props.onRevoke(props.session.token)}
				>
					{AUTH_MESSAGE.SESSION_REVOKE}
				</Button>
			</Show>
		}
	/>
);
