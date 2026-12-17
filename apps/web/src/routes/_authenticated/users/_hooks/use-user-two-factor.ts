import type { TUser } from "@app/schemas";
import type { Accessor } from "solid-js";
import {
	type TConfirmedAction,
	useConfirmedAction,
} from "#/routes/_authenticated/_hooks/use-confirmed-action.ts";
import { useUserTwoFactorReset } from "#/routes/_authenticated/users/_hooks/use-user-admin.ts";

export type TUserTwoFactor = {
	pending: Accessor<boolean>;
	confirm: TConfirmedAction<void>;
};

export const useUserTwoFactor = (user: Accessor<TUser>): TUserTwoFactor => {
	const reset = useUserTwoFactorReset();
	const confirm = useConfirmedAction<void>(
		(): void => void reset.mutate({ id: user().id }),
	);

	return { pending: (): boolean => reset.isPending, confirm };
};
