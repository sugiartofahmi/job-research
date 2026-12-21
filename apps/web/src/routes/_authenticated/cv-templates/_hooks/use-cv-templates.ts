import { CV_TEMPLATE_MESSAGE } from "@app/messages";
import type {
	cvTemplateCreateInputSchema,
	TCvTemplate,
	TCvTemplateIdInput,
	TCvTemplateList,
	TCvTemplateUpdateInput,
} from "@app/schemas";
import type { UseMutationResult } from "@tanstack/solid-query";
import type { Accessor } from "solid-js";
import type { z } from "zod";
import { orpc } from "#/libs/orpc/client.ts";
import { useProcedureMutation } from "#/libs/orpc/procedure-mutation.ts";
import {
	procedureQueryOptions,
	type TProcedureQueryOptions,
	useLoadedData,
} from "#/libs/orpc/procedure-query.ts";

export type TCvTemplateCreateMutationInput = z.input<
	typeof cvTemplateCreateInputSchema
>;

const cvTemplateKeys = (): readonly (readonly unknown[])[] => [
	orpc.cvTemplate.key(),
];

export const cvTemplateListOptions = (): TProcedureQueryOptions<
	TCvTemplateList,
	Error
> => procedureQueryOptions(orpc.cvTemplate.list, {});

export const useCvTemplateList = (): Accessor<TCvTemplateList> =>
	useLoadedData(cvTemplateListOptions);

export const useCvTemplateCreate = (
	onDone?: () => void,
): UseMutationResult<TCvTemplate, Error, TCvTemplateCreateMutationInput> => {
	const keys = cvTemplateKeys();

	return useProcedureMutation(orpc.cvTemplate.create, {
		message: CV_TEMPLATE_MESSAGE.CREATED,
		invalidates: keys,
		onDone,
	});
};

export const useCvTemplateUpdate = (
	onDone?: () => void,
): UseMutationResult<TCvTemplate, Error, TCvTemplateUpdateInput> => {
	const keys = cvTemplateKeys();

	return useProcedureMutation(orpc.cvTemplate.update, {
		message: CV_TEMPLATE_MESSAGE.UPDATED,
		invalidates: keys,
		onDone,
	});
};

export const useCvTemplateDelete = (
	onDone?: () => void,
): UseMutationResult<TCvTemplateIdInput, Error, TCvTemplateIdInput> => {
	const keys = cvTemplateKeys();

	return useProcedureMutation(orpc.cvTemplate.remove, {
		message: CV_TEMPLATE_MESSAGE.DELETED,
		invalidates: keys,
		onDone,
	});
};
