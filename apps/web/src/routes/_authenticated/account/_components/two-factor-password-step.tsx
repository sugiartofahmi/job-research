import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import { Button } from "@app/components/ui/button";
import { Field } from "@app/components/ui/field";
import { Input } from "@app/components/ui/input";
import { APP_MESSAGE, AUTH_MESSAGE } from "@app/messages";
import type { TOwnTwoFactor } from "#/routes/_authenticated/account/_hooks/use-own-two-factor.ts";

const PASSWORD_ID = "two-factor-password";

type TTwoFactorPasswordStepProps = {
	twoFactor: TOwnTwoFactor;
};

export const TwoFactorPasswordStep: Component<TTwoFactorPasswordStepProps> = (
	props,
): JSX.Element => (
	<form
		class="flex flex-col gap-3 sm:flex-row sm:items-end"
		onSubmit={(event) => {
			event.preventDefault();
			props.twoFactor.submitPassword();
		}}
	>
		<Field
			id={PASSWORD_ID}
			label={AUTH_MESSAGE.TWO_FACTOR_PASSWORD_PROMPT}
			class="flex-1"
		>
			{(control): JSX.Element => (
				<Input
					{...control}
					type="password"
					autocomplete="current-password"
					placeholder={AUTH_MESSAGE.PASSWORD_PLACEHOLDER}
					value={props.twoFactor.password()}
					onInput={(event) =>
						props.twoFactor.onPasswordChange(event.currentTarget.value)
					}
				/>
			)}
		</Field>
		<div class="flex gap-2">
			<Button
				type="button"
				variant="outline"
				onClick={() => props.twoFactor.cancel()}
			>
				{APP_MESSAGE.CANCEL}
			</Button>
			<Button
				type="submit"
				disabled={props.twoFactor.password() === ""}
				pending={props.twoFactor.pending()}
			>
				{AUTH_MESSAGE.TWO_FACTOR_CONTINUE}
			</Button>
		</div>
	</form>
);
