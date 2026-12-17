import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import { Field } from "@app/components/ui/field";
import { Input } from "@app/components/ui/input";

type TUserTextFieldProps = {
	id: string;
	label: string;
	value: string;
	errors: readonly unknown[];
	type?: "text" | "email" | "password";
	placeholder?: string;
	autocomplete?: string;
	hint?: string;
	disabled?: boolean;
	onBlur: () => void;
	onChange: (value: string) => void;
};

export const UserTextField: Component<TUserTextFieldProps> = (
	props,
): JSX.Element => {
	return (
		<Field
			id={props.id}
			label={props.label}
			info={props.hint}
			errors={props.errors}
		>
			{(control): JSX.Element => (
				<Input
					{...control}
					type={props.type ?? "text"}
					value={props.value}
					placeholder={props.placeholder}
					autocomplete={props.autocomplete}
					disabled={props.disabled}
					onBlur={() => props.onBlur()}
					onInput={(event) => props.onChange(event.currentTarget.value)}
				/>
			)}
		</Field>
	);
};
