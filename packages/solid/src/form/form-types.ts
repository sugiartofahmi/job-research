import type { JSX } from "@solidjs/web";
import type {
	DeepKeys,
	DeepValue,
	FieldApi,
	FieldApiOptions,
	FieldAsyncValidateOrFn,
	FieldValidateOrFn,
	FormApi,
	FormAsyncValidateOrFn,
	FormOptions,
	FormValidateOrFn,
} from "@tanstack/form-core";
import type { Accessor } from "solid-js";

type TCheck<TValues> = undefined | FormValidateOrFn<TValues>;
type TAsyncCheck<TValues> = undefined | FormAsyncValidateOrFn<TValues>;

type TFieldCheck<TValues, TName extends DeepKeys<TValues>> =
	| undefined
	| FieldValidateOrFn<TValues, TName, DeepValue<TValues, TName>>;

type TFieldAsyncCheck<TValues, TName extends DeepKeys<TValues>> =
	| undefined
	| FieldAsyncValidateOrFn<TValues, TName, DeepValue<TValues, TName>>;

export type TFormApi<TValues> = FormApi<
	TValues,
	TCheck<TValues>,
	TCheck<TValues>,
	TAsyncCheck<TValues>,
	TCheck<TValues>,
	TAsyncCheck<TValues>,
	TCheck<TValues>,
	TAsyncCheck<TValues>,
	TCheck<TValues>,
	TAsyncCheck<TValues>,
	TAsyncCheck<TValues>,
	unknown
>;

export type TFormOptions<TValues> = FormOptions<
	TValues,
	TCheck<TValues>,
	TCheck<TValues>,
	TAsyncCheck<TValues>,
	TCheck<TValues>,
	TAsyncCheck<TValues>,
	TCheck<TValues>,
	TAsyncCheck<TValues>,
	TCheck<TValues>,
	TAsyncCheck<TValues>,
	TAsyncCheck<TValues>,
	unknown
>;

export type TFormState<TValues> = TFormApi<TValues>["state"];

export type TFieldApi<TValues, TName extends DeepKeys<TValues>> = FieldApi<
	TValues,
	TName,
	DeepValue<TValues, TName>,
	TFieldCheck<TValues, TName>,
	TFieldCheck<TValues, TName>,
	TFieldAsyncCheck<TValues, TName>,
	TFieldCheck<TValues, TName>,
	TFieldAsyncCheck<TValues, TName>,
	TFieldCheck<TValues, TName>,
	TFieldAsyncCheck<TValues, TName>,
	TFieldCheck<TValues, TName>,
	TFieldAsyncCheck<TValues, TName>,
	TCheck<TValues>,
	TCheck<TValues>,
	TAsyncCheck<TValues>,
	TCheck<TValues>,
	TAsyncCheck<TValues>,
	TCheck<TValues>,
	TAsyncCheck<TValues>,
	TCheck<TValues>,
	TAsyncCheck<TValues>,
	TAsyncCheck<TValues>,
	unknown
>;

export type TFieldApiOptions<
	TValues,
	TName extends DeepKeys<TValues>,
> = FieldApiOptions<
	TValues,
	TName,
	DeepValue<TValues, TName>,
	TFieldCheck<TValues, TName>,
	TFieldCheck<TValues, TName>,
	TFieldAsyncCheck<TValues, TName>,
	TFieldCheck<TValues, TName>,
	TFieldAsyncCheck<TValues, TName>,
	TFieldCheck<TValues, TName>,
	TFieldAsyncCheck<TValues, TName>,
	TFieldCheck<TValues, TName>,
	TFieldAsyncCheck<TValues, TName>,
	TCheck<TValues>,
	TCheck<TValues>,
	TAsyncCheck<TValues>,
	TCheck<TValues>,
	TAsyncCheck<TValues>,
	TCheck<TValues>,
	TAsyncCheck<TValues>,
	TCheck<TValues>,
	TAsyncCheck<TValues>,
	TAsyncCheck<TValues>,
	unknown
>;

export type TFieldProps<TValues, TName extends DeepKeys<TValues>> = Omit<
	TFieldApiOptions<TValues, TName>,
	"form"
> & {
	children: (field: Accessor<TFieldApi<TValues, TName>>) => JSX.Element;
};

export type TSubscribeProps<TValues, TSelected> = {
	selector: (state: TFormState<TValues>) => TSelected;
	children: (selected: Accessor<TSelected>) => JSX.Element;
};

export type TSolidForm<TValues> = TFormApi<TValues> & {
	Field: <TName extends DeepKeys<TValues>>(
		props: TFieldProps<TValues, TName>,
	) => JSX.Element;
	Subscribe: <TSelected>(
		props: TSubscribeProps<TValues, TSelected>,
	) => JSX.Element;
	useSelector: <TSelected>(
		selector: (state: TFormState<TValues>) => TSelected,
	) => Accessor<TSelected>;
};
