import { Card, CardContent } from "@app/components/ui/card";
import { AUTH_MESSAGE, roleLabel } from "@app/messages";
import type { JSX } from "@solidjs/web";
import { type Component, Show } from "solid-js";
import { useSession } from "#/libs/auth/use-session.ts";

export const AccountSummary: Component = (): JSX.Element => {
	const session = useSession();

	return (
		<Show
			when={session()}
			fallback={
				<p class="text-sm text-muted-foreground">
					{AUTH_MESSAGE.NOT_SIGNED_IN}
				</p>
			}
		>
			{(me): JSX.Element => (
				<Card>
					<CardContent>
						<dl class="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
							<dt class="text-muted-foreground">{AUTH_MESSAGE.FIELD_NAME}</dt>
							<dd>{me().user.name}</dd>
							<dt class="text-muted-foreground">{AUTH_MESSAGE.FIELD_EMAIL}</dt>
							<dd>{me().user.email}</dd>
							<dt class="text-muted-foreground">{AUTH_MESSAGE.FIELD_ROLE}</dt>
							<dd>{roleLabel(me().user.role)}</dd>
						</dl>
					</CardContent>
				</Card>
			)}
		</Show>
	);
};
