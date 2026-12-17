import type { JSX } from "@solidjs/web";
import { type Component, Show } from "solid-js";
import { Button } from "@app/components/ui/button";
import { Card, CardHeader } from "@app/components/ui/card";
import { CardHeading } from "@app/components/ui/card-heading";
import { USER_MESSAGE } from "@app/messages";
import { type TUser, type TUserStatus, USER_STATUS } from "@app/schemas";
import { UserCheck, UserX } from "@lucide/solid";
import { match } from "ts-pattern";
import { ConfirmDialog } from "#/routes/_authenticated/_components/confirm-dialog.tsx";
import { UserStatusBadge } from "#/routes/_authenticated/users/_components/user-status-badge.tsx";
import { useUserAccess } from "#/routes/_authenticated/users/_hooks/use-user-access.ts";

type TUserAccessCardProps = {
	user: TUser;
};

const accessDescription = (status: TUserStatus): string =>
	match(status)
		.with(USER_STATUS.ACTIVE, () => USER_MESSAGE.ACCESS_ACTIVE_DESCRIPTION)
		.with(USER_STATUS.PENDING, () => USER_MESSAGE.ACCESS_PENDING_DESCRIPTION)
		.with(
			USER_STATUS.DEACTIVATED,
			() => USER_MESSAGE.ACCESS_DEACTIVATED_DESCRIPTION,
		)
		.exhaustive();

export const UserAccessCard: Component<TUserAccessCardProps> = (
	props,
): JSX.Element => {
	const access = useUserAccess(() => props.user);

	return (
		<Card>
			<CardHeader class="flex flex-row items-start justify-between gap-4">
				<div class="flex flex-col gap-1.5">
					<CardHeading info={accessDescription(access.status())}>
						{USER_MESSAGE.ACCESS_TITLE}
						<UserStatusBadge status={access.status()} />
					</CardHeading>
				</div>
				<Button
					variant={access.deactivated() ? "default" : "outline"}
					size="sm"
					pending={access.pending()}
					onClick={() => access.confirm.request()}
					class={
						access.deactivated()
							? undefined
							: "text-destructive hover:text-destructive"
					}
				>
					<Show when={access.deactivated()} fallback={<UserX />}>
						<UserCheck />
					</Show>
					{access.deactivated()
						? USER_MESSAGE.ACTION_REACTIVATE
						: USER_MESSAGE.ACTION_DEACTIVATE}
				</Button>
			</CardHeader>
			<ConfirmDialog
				open={access.confirm.open()}
				title={
					access.deactivated()
						? USER_MESSAGE.REACTIVATE_CONFIRM_TITLE
						: USER_MESSAGE.DEACTIVATE_CONFIRM_TITLE
				}
				description={
					access.deactivated()
						? USER_MESSAGE.REACTIVATE_CONFIRM_DESCRIPTION
						: USER_MESSAGE.DEACTIVATE_CONFIRM_DESCRIPTION
				}
				confirmLabel={
					access.deactivated()
						? USER_MESSAGE.ACTION_REACTIVATE
						: USER_MESSAGE.ACTION_DEACTIVATE
				}
				destructive={!access.deactivated()}
				onOpenChange={access.confirm.onOpenChange}
				onConfirm={access.confirm.onConfirm}
			/>
		</Card>
	);
};
