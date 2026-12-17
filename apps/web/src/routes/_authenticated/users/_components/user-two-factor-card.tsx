import type { JSX } from "@solidjs/web";
import { type Component, Show } from "solid-js";
import { Badge } from "@app/components/ui/badge";
import { Button } from "@app/components/ui/button";
import { Card, CardHeader } from "@app/components/ui/card";
import { CardHeading } from "@app/components/ui/card-heading";
import { USER_MESSAGE } from "@app/messages";
import type { TUser } from "@app/schemas";
import { ShieldOff } from "@lucide/solid";
import { ConfirmDialog } from "#/routes/_authenticated/_components/confirm-dialog.tsx";
import { useUserTwoFactor } from "#/routes/_authenticated/users/_hooks/use-user-two-factor.ts";

type TUserTwoFactorCardProps = {
	user: TUser;
};

export const UserTwoFactorCard: Component<TUserTwoFactorCardProps> = (
	props,
): JSX.Element => {
	const twoFactor = useUserTwoFactor(() => props.user);
	const enabled = (): boolean => props.user.twoFactorEnabled;

	return (
		<Card>
			<CardHeader class="flex flex-row items-start justify-between gap-4">
				<div class="flex flex-col gap-1.5">
					<CardHeading
						info={
							enabled()
								? USER_MESSAGE.TWO_FACTOR_ON_DESCRIPTION
								: USER_MESSAGE.TWO_FACTOR_OFF_DESCRIPTION
						}
					>
						{USER_MESSAGE.TWO_FACTOR_TITLE}
						<Badge variant="outline" class="gap-1.5 font-normal">
							<span
								class={
									enabled()
										? "size-1.5 rounded-full bg-emerald-500"
										: "size-1.5 rounded-full bg-muted-foreground"
								}
							/>
							{enabled()
								? USER_MESSAGE.TWO_FACTOR_ON
								: USER_MESSAGE.TWO_FACTOR_OFF}
						</Badge>
					</CardHeading>
				</div>
				<Show when={enabled()}>
					<Button
						variant="outline"
						size="sm"
						pending={twoFactor.pending()}
						class="text-destructive hover:text-destructive"
						onClick={() => twoFactor.confirm.request()}
					>
						<ShieldOff />
						{USER_MESSAGE.TWO_FACTOR_RESET}
					</Button>
				</Show>
			</CardHeader>
			<ConfirmDialog
				open={twoFactor.confirm.open()}
				title={USER_MESSAGE.TWO_FACTOR_RESET_CONFIRM_TITLE}
				description={USER_MESSAGE.TWO_FACTOR_RESET_CONFIRM_DESCRIPTION}
				confirmLabel={USER_MESSAGE.TWO_FACTOR_RESET}
				destructive
				onOpenChange={twoFactor.confirm.onOpenChange}
				onConfirm={twoFactor.confirm.onConfirm}
			/>
		</Card>
	);
};
