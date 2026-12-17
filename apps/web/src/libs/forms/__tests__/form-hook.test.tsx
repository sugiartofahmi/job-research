import { createForm } from "@app/solid/form";
import { fireEvent, render, screen } from "@solidjs/testing-library";
import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import { describe, expect, it, vi } from "vitest";
import { loginInputSchema, type TLoginInput } from "@app/schemas";
import { formSubmitHandler } from "#/libs/forms/form-hook.ts";
import { AuthField } from "#/routes/_components/auth-field.tsx";

const LABEL = "Email";
const SUBMIT = "Send";
const ADDRESS = "ada@test.app";
const PASSWORD_LABEL = "Password";
const PASSWORD = "Password123";

type TEmailFormProps = {
	onSend: (email: string) => void;
};

const EmailForm: Component<TEmailFormProps> = (props): JSX.Element => {
	const form = createForm<{ email: string }>(() => ({
		defaultValues: { email: "" },
		onSubmit: ({ value }): void => props.onSend(value.email),
	}));

	return (
		<form onSubmit={formSubmitHandler(form)}>
			<form.Field name="email">
				{(field): JSX.Element => (
					<AuthField
						id={field().name}
						label={LABEL}
						type="email"
						placeholder={LABEL}
						value={field().state.value}
						errorMap={field().state.meta.errorMap}
						onBlur={() => field().handleBlur()}
						onChange={(next) => field().handleChange(next)}
					/>
				)}
			</form.Field>
			<button type="submit">{SUBMIT}</button>
		</form>
	);
};

type TSignInFormProps = {
	onSend: (value: TLoginInput) => void;
};

const SignInForm: Component<TSignInFormProps> = (props): JSX.Element => {
	const form = createForm<TLoginInput>(() => ({
		defaultValues: { email: "", password: "" },
		validators: { onBlur: loginInputSchema, onSubmit: loginInputSchema },
		onSubmit: ({ value }): void => props.onSend(value),
	}));

	return (
		<form onSubmit={formSubmitHandler(form)}>
			<form.Field name="email">
				{(field): JSX.Element => (
					<AuthField
						id={field().name}
						label={LABEL}
						type="email"
						placeholder={LABEL}
						value={field().state.value}
						errorMap={field().state.meta.errorMap}
						onBlur={() => field().handleBlur()}
						onChange={(next) => field().handleChange(next)}
					/>
				)}
			</form.Field>
			<form.Field name="password">
				{(field): JSX.Element => (
					<AuthField
						id={field().name}
						label={PASSWORD_LABEL}
						type="password"
						placeholder={PASSWORD_LABEL}
						value={field().state.value}
						errorMap={field().state.meta.errorMap}
						onBlur={() => field().handleBlur()}
						onChange={(next) => field().handleChange(next)}
					/>
				)}
			</form.Field>
			<button type="submit">{SUBMIT}</button>
		</form>
	);
};

const emailFillAndLeave = (): void => {
	const email = screen.getByLabelText(LABEL);
	fireEvent.input(email, { target: { value: ADDRESS } });
	fireEvent.blur(email);
};

describe("formSubmitHandler", () => {
	it("sends on Enter when an earlier blur found the last field empty", async (): Promise<void> => {
		const onSend = vi.fn();
		render((): JSX.Element => <SignInForm onSend={onSend} />);

		emailFillAndLeave();
		const password = screen.getByLabelText(PASSWORD_LABEL);
		fireEvent.input(password, { target: { value: PASSWORD } });
		fireEvent.submit(password);

		await vi.waitFor((): void => {
			expect(onSend).toHaveBeenCalledExactlyOnceWith({
				email: ADDRESS,
				password: PASSWORD,
			});
		});
	});

	it("does not send while a field is still invalid", async (): Promise<void> => {
		const onSend = vi.fn();
		render((): JSX.Element => <SignInForm onSend={onSend} />);

		emailFillAndLeave();
		fireEvent.submit(screen.getByLabelText(PASSWORD_LABEL));

		expect(await screen.findByRole("alert")).toBeInTheDocument();
		expect(onSend).not.toHaveBeenCalled();
	});

	it("sends what was typed and keeps the page", async (): Promise<void> => {
		const onSend = vi.fn();
		render((): JSX.Element => <EmailForm onSend={onSend} />);

		fireEvent.input(screen.getByLabelText(LABEL), {
			target: { value: ADDRESS },
		});
		const stayed = fireEvent.submit(
			screen.getByRole("button", { name: SUBMIT }),
		);

		await vi.waitFor((): void => {
			expect(onSend).toHaveBeenCalledExactlyOnceWith(ADDRESS);
		});
		expect(stayed).toBe(false);
	});
});
