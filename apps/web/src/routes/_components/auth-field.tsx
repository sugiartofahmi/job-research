import { Field } from "@app/components/ui/field";
import { Input } from "@app/components/ui/input";
import type { ComponentProps, JSX } from "@solidjs/web";
import type { Component } from "solid-js";

type TInputProps = ComponentProps<"input">;

type TAuthFieldProps = {
	id: string;
	label: string;
	type: TInputProps["type"];
	placeholder: string;
	value: string;
	errorMap: Partial<Record<string, unknown>>;
	autocomplete?: TInputProps["autocomplete"];
	hint?: string;
	labelAside?: JSX.Element;
	onBlur: () => void;
	onChange: (value: string) => void;
};

export const AuthField: Component<TAuthFieldProps> = (props): JSX.Element => (
	<Field
		id={props.id}
		label={props.label}
		labelAside={props.labelAside}
		info={props.hint}
		errorMap={props.errorMap}
	>
		{(control): JSX.Element => (
			<Input
				{...control}
				type={props.type}
				autocomplete={props.autocomplete}
				placeholder={props.placeholder}
				value={props.value}
				onBlur={() => props.onBlur()}
				onInput={(event) => props.onChange(event.currentTarget.value)}
			/>
		)}
	</Field>
);
