import {
	createForm,
	type TFormOptions,
	type TSolidForm,
} from "@app/solid/form";
import { formSubmitHandler, type TFormHook } from "#/libs/forms/form-hook.ts";
import {
	type TConfirmedAction,
	useConfirmedAction,
} from "#/routes/_authenticated/_hooks/use-confirmed-action.ts";

export type TConfirmedForm<TValues> = TFormHook<TValues> & {
	confirm: TConfirmedAction<TValues>;
};

type TFormChecks<TValues> = NonNullable<TFormOptions<TValues>["validators"]>;

type TConfirmedFormOptions<TValues> = {
	readonly defaultValues: TValues;
	schema: TFormChecks<TValues>["onChange"];
	run: (value: TValues, form: TSolidForm<TValues>) => void;
};

export const useConfirmedForm = <TValues>(
	options: TConfirmedFormOptions<TValues>,
): TConfirmedForm<TValues> => {
	const confirm = useConfirmedAction<TValues>((value): void =>
		options.run(value, form),
	);

	const form: TSolidForm<TValues> = createForm<TValues>(() => ({
		defaultValues: options.defaultValues,
		validators: { onChange: options.schema },
		onSubmit: ({ value }): void => confirm.request(value),
	}));

	return { form, onSubmit: formSubmitHandler(form), confirm };
};
