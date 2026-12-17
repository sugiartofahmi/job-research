import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import { Button } from "@app/components/ui/button";
import { Stagger, StaggerItem } from "@app/components/motion/stagger";
import { AUTH_MESSAGE } from "@app/messages";
import { MailCheck } from "@lucide/solid";
import { AuthFooterLink } from "#/routes/_components/auth-footer-link.tsx";
import { AuthHeading } from "#/routes/_components/auth-heading.tsx";
import { useVerificationResend } from "#/routes/_public/register/_hooks/use-verification-resend.ts";

type TCheckEmailProps = {
	email: string;
};

export const CheckEmail: Component<TCheckEmailProps> = (props): JSX.Element => {
	const verification = useVerificationResend(() => props.email);

	return (
		<Stagger class="flex flex-col items-center gap-6 text-center">
			<StaggerItem>
				<div class="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
					<MailCheck class="size-6" />
				</div>
			</StaggerItem>
			<StaggerItem>
				<AuthHeading
					title={AUTH_MESSAGE.CHECK_EMAIL_TITLE}
					description={AUTH_MESSAGE.CHECK_EMAIL_DESCRIPTION}
				/>
			</StaggerItem>
			<StaggerItem>
				<p class="font-medium">{props.email}</p>
			</StaggerItem>
			<StaggerItem class="w-full">
				<Button
					variant="outline"
					class="w-full"
					pending={verification.pending()}
					onClick={verification.resend}
				>
					{AUTH_MESSAGE.VERIFICATION_RESEND}
				</Button>
			</StaggerItem>
			<StaggerItem>
				<AuthFooterLink label={AUTH_MESSAGE.BACK_TO_SIGN_IN} to="/login" />
			</StaggerItem>
		</Stagger>
	);
};
