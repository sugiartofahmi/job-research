import type {
	TCvContent,
	TCvTemplate,
	TCvTemplateList,
	TProfileParseCvInput,
	TProfileUpdateInput,
	TUserProfile,
} from "@app/schemas";
import {
	type UseMutationResult,
	type UseQueryResult,
	useMutation,
	useQuery,
} from "@tanstack/solid-query";
import type { Accessor } from "solid-js";
import { orpc } from "#/libs/orpc/client.ts";
import { useProcedureMutation } from "#/libs/orpc/procedure-mutation.ts";
import {
	procedureQueryOptions,
	type TProcedureQueryOptions,
	useLoadedData,
} from "#/libs/orpc/procedure-query.ts";
import { toastError } from "#/libs/orpc/toast-error.ts";

export type TProfilePreviewCvInput = {
	readonly cvTemplateId: string;
};

const profileKeys = (): readonly (readonly unknown[])[] => {
	const profileKey = orpc.profile.key();
	return [profileKey];
};

const profileAndCreditKeys = (): readonly (readonly unknown[])[] => {
	const profileKey = orpc.profile.key();
	const creditKey = orpc.credit.key();
	return [profileKey, creditKey];
};

export const profileGetOptions = (): TProcedureQueryOptions<
	TUserProfile,
	Error
> => procedureQueryOptions(orpc.profile.get, {});

export const cvTemplateListOptions = (): TProcedureQueryOptions<
	TCvTemplateList,
	Error
> => procedureQueryOptions(orpc.cvTemplate.list, {});

export const useProfile = (): Accessor<TUserProfile> =>
	useLoadedData(profileGetOptions);

export const useCvTemplateList = (
	enabled: Accessor<boolean>,
): UseQueryResult<TCvTemplateList, Error> =>
	useQuery(() => {
		const baseOptions = cvTemplateListOptions();
		const isEnabled = enabled();
		return {
			...baseOptions,
			enabled: isEnabled,
		};
	});

export const useProfileUpdate = (
	onDone?: () => void,
): UseMutationResult<TUserProfile, Error, TProfileUpdateInput> => {
	const invalidates = profileKeys();
	return useProcedureMutation(orpc.profile.update, {
		message: "Profile saved",
		invalidates,
		onDone,
	});
};

export const useProfileParseCv = (
	onDone?: () => void,
): UseMutationResult<TCvContent, Error, TProfileParseCvInput> => {
	const invalidates = profileAndCreditKeys();
	return useProcedureMutation(orpc.profile.parseCv, {
		message: "CV parsed and profile updated",
		invalidates,
		onDone,
	});
};

export const useProfilePreviewCv = (): UseMutationResult<
	TCvTemplate,
	Error,
	TProfilePreviewCvInput
> =>
	useMutation(() => {
		const mutationKey = orpc.profile.previewCv.mutationKey();
		return orpc.profile.previewCv.mutationOptions({
			mutationKey,
			onError: toastError,
		});
	});
