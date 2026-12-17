import { Button } from "@app/components/ui/button";
import { Card, CardContent, CardHeader } from "@app/components/ui/card";
import { CardHeading } from "@app/components/ui/card-heading";
import { Skeleton } from "@app/components/ui/skeleton";
import { USER_MESSAGE } from "@app/messages";
import type { JSX } from "@solidjs/web";
import { type Component, For, Match, Switch } from "solid-js";
import { SessionItem } from "#/routes/_authenticated/_components/session-item.tsx";
import { useUserSessionList } from "#/routes/_authenticated/users/_hooks/use-user-session-list.ts";

type TUserSessionsCardProps = {
	userId: string;
};

export const UserSessionsCard: Component<TUserSessionsCardProps> = (
	props,
): JSX.Element => {
	const list = useUserSessionList(() => props.userId);

	return (
		<Card>
			<CardHeader class="flex flex-row items-start justify-between gap-4">
				<div class="flex flex-col gap-1.5">
					<CardHeading info={USER_MESSAGE.SESSIONS_DESCRIPTION}>
						{USER_MESSAGE.SESSIONS_TITLE}
					</CardHeading>
				</div>
				<Button
					variant="outline"
					size="sm"
					disabled={list.isEmpty() || list.pending()}
					pending={list.revokingAll()}
					onClick={() => list.revokeAll()}
				>
					{USER_MESSAGE.SESSIONS_REVOKE_ALL}
				</Button>
			</CardHeader>
			<CardContent>
				<Switch
					fallback={
						<ul class="divide-y">
							<For
								each={list.sessions()}
								keyed={(session): string => session.id}
							>
								{(session): JSX.Element => (
									<SessionItem
										userAgent={session().userAgent}
										ipAddress={session().ipAddress}
										createdAt={session().createdAt}
										updatedAt={session().updatedAt}
										action={
											<Button
												variant="ghost"
												size="sm"
												disabled={list.pending()}
												pending={list.revokingId() === session().id}
												onClick={() => list.revoke(session().id)}
											>
												{USER_MESSAGE.SESSION_REVOKE}
											</Button>
										}
									/>
								)}
							</For>
						</ul>
					}
				>
					<Match when={list.isLoading()}>
						<Skeleton class="h-14 w-full" />
					</Match>
					<Match when={list.isError()}>
						<p class="text-sm text-destructive">
							{USER_MESSAGE.SESSIONS_LOAD_FAILED}
						</p>
					</Match>
					<Match when={list.isEmpty()}>
						<p class="text-sm text-muted-foreground">
							{USER_MESSAGE.SESSIONS_EMPTY}
						</p>
					</Match>
				</Switch>
			</CardContent>
		</Card>
	);
};
