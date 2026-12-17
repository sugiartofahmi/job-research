import { A } from "@mobily/ts-belt";
import type { JSX } from "@solidjs/web";
import { type Component, Show } from "solid-js";
import type { TClass } from "../lib/polymorphic.ts";
import { cn } from "../lib/utils.ts";
import {
	FieldError,
	fieldErrorMessage,
	type TFieldErrorSource,
} from "./field-error.tsx";
import { InfoTooltip } from "./info-tooltip.tsx";
import { Label } from "./label.tsx";

const LABEL_SUFFIX = "-label";
const DESCRIPTION_SUFFIX = "-description";
const ERROR_SUFFIX = "-error";
const ID_SEPARATOR = " ";

export type TFieldControlProps = {
	readonly id: string;
	readonly "aria-labelledby": string;
	readonly "aria-describedby": string | undefined;
	readonly "aria-invalid": "true" | "false";
};

type TFieldProps = TFieldErrorSource & {
	id: string;
	label: JSX.Element;
	info?: JSX.Element;
	description?: JSX.Element;
	labelAside?: JSX.Element;
	class?: TClass;
	labelClass?: TClass;
	children: (control: TFieldControlProps) => JSX.Element;
};

export const fieldLabelId = (id: string): string => `${id}${LABEL_SUFFIX}`;

export const fieldDescriptionId = (id: string): string =>
	`${id}${DESCRIPTION_SUFFIX}`;

export const fieldErrorId = (id: string): string => `${id}${ERROR_SUFFIX}`;

const describedBy = (
	ids: readonly (string | undefined)[],
): string | undefined => {
	const present = A.filter(ids, (id): id is string => id !== undefined);
	return A.isEmpty(present) ? undefined : A.join(present, ID_SEPARATOR);
};

export const fieldControlProps = (
	id: string,
	hasDescription: boolean,
	invalid: boolean,
): TFieldControlProps => ({
	id,
	"aria-labelledby": fieldLabelId(id),
	"aria-describedby": describedBy([
		hasDescription ? fieldDescriptionId(id) : undefined,
		invalid ? fieldErrorId(id) : undefined,
	]),
	"aria-invalid": invalid ? "true" : "false",
});

export const Field: Component<TFieldProps> = (props): JSX.Element => {
	const hasDescription = (): boolean => Boolean(props.description);
	const current = (): TFieldControlProps =>
		fieldControlProps(
			props.id,
			hasDescription(),
			fieldErrorMessage(props) !== undefined,
		);
	const control: TFieldControlProps = {
		get id(): string {
			return current().id;
		},
		get "aria-labelledby"(): string {
			return current()["aria-labelledby"];
		},
		get "aria-describedby"(): string | undefined {
			return current()["aria-describedby"];
		},
		get "aria-invalid"(): "true" | "false" {
			return current()["aria-invalid"];
		},
	};

	return (
		<div class={cn("flex flex-col gap-2", props.class)}>
			<div class="flex items-center justify-between gap-2">
				<div class="flex items-center gap-1.5">
					<Label
						id={fieldLabelId(props.id)}
						for={props.id}
						class={props.labelClass}
					>
						{props.label}
					</Label>
					<Show when={props.info}>
						<InfoTooltip content={props.info} />
					</Show>
				</div>
				{props.labelAside}
			</div>
			{props.children(control)}
			<Show when={hasDescription()}>
				<p
					id={fieldDescriptionId(props.id)}
					class="text-xs text-muted-foreground"
				>
					{props.description}
				</p>
			</Show>
			<FieldError
				id={fieldErrorId(props.id)}
				errors={props.errors}
				errorMap={props.errorMap}
			/>
		</div>
	);
};
