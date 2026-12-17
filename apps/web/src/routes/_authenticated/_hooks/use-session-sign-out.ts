import { AUTH_MESSAGE } from "@app/messages";
import { useQueryClient } from "@tanstack/solid-query";
import { useNavigate } from "@tanstack/solid-router";
import { toast } from "solid-sonner";
import { authClient } from "#/libs/auth/client.ts";
import { sessionClear } from "#/libs/auth/session-store.ts";
import { signOutPerform } from "#/libs/auth/sign-out.ts";

export const useSessionSignOut = (): (() => Promise<void>) => {
	const navigate = useNavigate();
	const queryClient = useQueryClient();

	return (): Promise<void> =>
		signOutPerform({
			signOut: () => authClient.signOut(),
			queryClient,
			onSignedOut: (): void => {
				sessionClear();
				void navigate({ to: "/login" });
			},
			onFailure: (): void => {
				toast.error(AUTH_MESSAGE.SIGN_OUT_FAILED);
			},
		});
};
