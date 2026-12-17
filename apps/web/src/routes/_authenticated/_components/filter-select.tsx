import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import { Field } from "@app/components/ui/field";
import {
	Select,
	SelectContent,
	SelectTrigger,
	type TSelectOption,
} from "@app/components/ui/select";
import { TABLE_MESSAGE } from "@app/messages";
import { A } from "@mobily/ts-belt";

const ANY_VALUE = "__any__";

export type TFilterOption = {
	value: string;
	label: string;
};

type TFilterSelectProps = {
	id: string;
	label: string;
	value: string | undefined;
	options: readonly TFilterOption[];
	onChange: (value: string | undefined) => void;
};

const withAny = (options: readonly TFilterOption[]): readonly TSelectOption[] =>
	A.prepend(options, { value: ANY_VALUE, label: TABLE_MESSAGE.FILTER_ANY });

export const FilterSelect: Component<TFilterSelectProps> = (
	props,
): JSX.Element => (
	<Field id={props.id} label={props.label}>
		{(control): JSX.Element => (
			<Select
				options={withAny(props.options)}
				value={props.value ?? ANY_VALUE}
				onChange={(value) =>
					props.onChange(value === ANY_VALUE ? undefined : value)
				}
			>
				<SelectTrigger {...control} class="w-full" />
				<SelectContent />
			</Select>
		)}
	</Field>
);
