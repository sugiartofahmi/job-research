import { Input } from "@app/components/ui/input";
import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import type { TSearchControl } from "#/libs/forms/use-search-form.ts";
import { useListSearchForm } from "#/routes/_authenticated/_hooks/use-list-search-form.ts";

export type TSearchBoxProps = {
	control: TSearchControl;
	placeholder: string;
	label: string;
};

export const SearchBox: Component<TSearchBoxProps> = (props): JSX.Element => {
	const { form, onSubmit } = useListSearchForm({
		value: () => props.control.value(),
		onChange: (next) => props.control.onChange(next),
	});

	return (
		<form onSubmit={onSubmit} class="max-w-sm">
			<form.Field name="search">
				{(field): JSX.Element => (
					<Input
						type="search"
						placeholder={props.placeholder}
						aria-label={props.label}
						value={field().state.value ?? ""}
						onBlur={() => field().handleBlur()}
						onInput={(event) => field().handleChange(event.currentTarget.value)}
					/>
				)}
			</form.Field>
		</form>
	);
};
