import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import { Button } from "@app/components/ui/button";
import { Field } from "@app/components/ui/field";
import { Input } from "@app/components/ui/input";
import { APP_MESSAGE, AUTH_MESSAGE } from "@app/messages";
import { QrCode } from "@app/solid/qr-code";
import type { TOwnTwoFactor } from "#/routes/_authenticated/account/_hooks/use-own-two-factor.ts";

const CODE_ID = "two-factor-setup-code";
const QR_SIZE = 168;

type TTwoFactorSetupStepProps = {
	twoFactor: TOwnTwoFactor;
};

export const TwoFactorSetupStep: Component<TTwoFactorSetupStepProps> = (
	props,
): JSX.Element => (
	<form
		class="flex flex-col gap-5 sm:flex-row sm:items-start"
		onSubmit={(event) => {
			event.preventDefault();
			props.twoFactor.verifySetup();
		}}
	>
		<div class="shrink-0 self-center rounded-lg bg-white p-3 sm:self-start">
			<QrCode
				value={props.twoFactor.totpUri()}
				size={QR_SIZE}
				title={AUTH_MESSAGE.TWO_FACTOR_SCAN}
			/>
		</div>
		<div class="flex flex-1 flex-col gap-4">
			<p class="text-sm text-muted-foreground">
				{AUTH_MESSAGE.TWO_FACTOR_SCAN}
			</p>
			<div class="flex flex-col gap-1">
				<span class="text-xs text-muted-foreground">
					{AUTH_MESSAGE.TWO_FACTOR_MANUAL_KEY}
				</span>
				<code class="break-all rounded bg-muted px-2 py-1 font-mono text-xs">
					{props.twoFactor.manualKey()}
				</code>
			</div>
			<Field id={CODE_ID} label={AUTH_MESSAGE.FIELD_TWO_FACTOR_CODE}>
				{(control): JSX.Element => (
					<Input
						{...control}
						inputmode="numeric"
						autocomplete="one-time-code"
						placeholder={AUTH_MESSAGE.TWO_FACTOR_CODE_PLACEHOLDER}
						value={props.twoFactor.code()}
						onInput={(event) =>
							props.twoFactor.onCodeChange(event.currentTarget.value)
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
					disabled={props.twoFactor.code() === ""}
					pending={props.twoFactor.pending()}
				>
					{AUTH_MESSAGE.TWO_FACTOR_VERIFY_AND_ENABLE}
				</Button>
			</div>
		</div>
	</form>
);
