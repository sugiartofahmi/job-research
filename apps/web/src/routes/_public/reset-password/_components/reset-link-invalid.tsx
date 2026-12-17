import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import { Stagger, StaggerItem } from "@app/components/motion/stagger";
import { Button } from "@app/components/ui/button";
import { AUTH_MESSAGE } from "@app/messages";
import { Link } from "@tanstack/solid-router";
import { LinkIcon } from "@lucide/solid";
import { AuthFooterLink } from "#/routes/_components/auth-footer-link.tsx";
import { AuthHeading } from "#/routes/_components/auth-heading.tsx";

export const ResetLinkInvalid: Component = (): JSX.Element => (
	<Stagger class="flex flex-col items-center gap-6 text-center">
		<StaggerItem>
			<div class="flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
				<LinkIcon class="size-6" />
			</div>
		</StaggerItem>
		<StaggerItem>
			<AuthHeading
				title={AUTH_MESSAGE.RESET_TITLE}
				description={AUTH_MESSAGE.RESET_LINK_INVALID}
			/>
		</StaggerItem>
		<StaggerItem class="w-full">
			<Button as={Link} to="/forgot-password" class="w-full">
				{AUTH_MESSAGE.REQUEST_NEW_LINK}
			</Button>
		</StaggerItem>
		<StaggerItem>
			<AuthFooterLink label={AUTH_MESSAGE.BACK_TO_SIGN_IN} to="/login" />
		</StaggerItem>
	</Stagger>
);
