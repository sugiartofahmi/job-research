import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import { Field } from "@app/components/ui/field";
import { Input } from "@app/components/ui/input";
import { TABLE_MESSAGE } from "@app/messages";
import type { TDayRange } from "#/libs/table/day-range.ts";

type TDateRangeFieldsProps = {
	idPrefix: string;
	label: string;
	range: TDayRange;
	onChange: (patch: TDayRange) => void;
	children?: JSX.Element;
};

const BOUND_LABEL_CLASS = "text-xs text-muted-foreground";

export const DateRangeFields: Component<TDateRangeFieldsProps> = (
	props,
): JSX.Element => (
	<div class="grid gap-1.5">
		<span class="text-sm font-medium">{props.label}</span>
		{props.children}
		<div class="grid grid-cols-2 gap-2">
			<Field
				id={`${props.idPrefix}-from`}
				label={TABLE_MESSAGE.FILTER_FROM}
				class="gap-1"
				labelClass={BOUND_LABEL_CLASS}
			>
				{(control): JSX.Element => (
					<Input
						{...control}
						type="date"
						max={props.range.dateTo}
						value={props.range.dateFrom ?? ""}
						onInput={(event) =>
							props.onChange({ dateFrom: event.currentTarget.value })
						}
					/>
				)}
			</Field>
			<Field
				id={`${props.idPrefix}-to`}
				label={TABLE_MESSAGE.FILTER_TO}
				class="gap-1"
				labelClass={BOUND_LABEL_CLASS}
			>
				{(control): JSX.Element => (
					<Input
						{...control}
						type="date"
						min={props.range.dateFrom}
						value={props.range.dateTo ?? ""}
						onInput={(event) =>
							props.onChange({ dateTo: event.currentTarget.value })
						}
					/>
				)}
			</Field>
		</div>
	</div>
);
