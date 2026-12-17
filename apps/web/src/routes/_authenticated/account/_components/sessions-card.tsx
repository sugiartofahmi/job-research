import type { JSX } from "@solidjs/web";
import { type Component, For, Match, Switch } from "solid-js";
import { Button } from "@app/components/ui/button";
import { Card, CardContent, CardHeader } from "@app/components/ui/card";
import { CardHeading } from "@app/components/ui/card-heading";
import { Skeleton } from "@app/components/ui/skeleton";
import { AUTH_MESSAGE } from "@app/messages";
import { SessionRow } from "#/routes/_authenticated/account/_components/session-row.tsx";
import { useOwnSessions } from "#/routes/_authenticated/account/_hooks/use-own-sessions.ts";

export const SessionsCard: Component = (): JSX.Element => {
	const own = useOwnSessions();

	return (
		<Card>
			<CardHeader class="flex flex-row items-start justify-between gap-4">
				<div class="flex flex-col gap-1.5">
					<CardHeading info={AUTH_MESSAGE.SESSIONS_DESCRIPTION}>
						{AUTH_MESSAGE.SESSIONS_TITLE}
					</CardHeading>
				</div>
				<Button
					variant="outline"
					size="sm"
					disabled={!own.hasOthers() || own.pending()}
					pending={own.revokingOthers()}
					onClick={() => own.revokeOthers()}
				>
					{AUTH_MESSAGE.SESSION_REVOKE_OTHERS}
				</Button>
			</CardHeader>
			<CardContent>
				<Switch
					fallback={
						<ul class="divide-y">
							<For
								each={own.sessions()}
								keyed={(session): string => session.id}
							>
								{(session): JSX.Element => (
									<SessionRow
										session={session()}
										disabled={own.pending()}
										pending={own.revokingToken() === session().token}
										onRevoke={own.revoke}
									/>
								)}
							</For>
						</ul>
					}
				>
					<Match when={own.isLoading()}>
						<Skeleton class="h-14 w-full" />
					</Match>
					<Match when={own.isError()}>
						<p class="text-sm text-destructive">
							{AUTH_MESSAGE.SESSIONS_LOAD_FAILED}
						</p>
					</Match>
				</Switch>
			</CardContent>
		</Card>
	);
};
