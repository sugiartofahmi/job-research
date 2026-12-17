import { AUTH_MESSAGE } from "@app/messages";
import { useMutation } from "@tanstack/solid-query";
import type { Accessor } from "solid-js";
import { toast } from "solid-sonner";
import { verificationResend } from "#/libs/auth/verification-resend.ts";

export type TVerificationResend = {
	pending: Accessor<boolean>;
	resend: () => void;
};

export const useVerificationResend = (
	email: Accessor<string>,
): TVerificationResend => {
	const mutation = useMutation(() => ({
		mutationFn: (): Promise<void> => verificationResend(email()),
		onSuccess: (): void => {
			toast.success(AUTH_MESSAGE.VERIFICATION_RESENT);
		},
		onError: (): void => {
			toast.error(AUTH_MESSAGE.VERIFICATION_RESEND_FAILED);
		},
	}));

	return {
		pending: (): boolean => mutation.isPending,
		resend: (): void => void mutation.mutate(),
	};
};
