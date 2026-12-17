import { searchQuerySchema } from "@app/schemas";
import { z } from "zod";
import type { TFormHook } from "#/libs/forms/form-hook.ts";
import {
	type TSearchControl,
	type TSearchValues,
	useSearchForm,
} from "#/libs/forms/use-search-form.ts";

const listSearchFormSchema = z.object({ search: searchQuerySchema.optional() });

export const useListSearchForm = (
	control: TSearchControl,
): TFormHook<TSearchValues> => useSearchForm(listSearchFormSchema, control);
