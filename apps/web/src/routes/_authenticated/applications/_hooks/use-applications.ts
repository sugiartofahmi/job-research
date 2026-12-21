import {
	APPLICATION_CV_STATUS,
	APPLICATION_STATUS,
	type applicationAddNoteInputSchema,
	type TApplication,
	type TApplicationCreateManualInput,
	type TApplicationCvPdfOutput,
	type TApplicationDeleteNoteInput,
	type TApplicationDeleteNoteOutput,
	type TApplicationIdInput,
	type TApplicationList,
	type TApplicationListInput,
	type TApplicationNote,
	type TApplicationNotesList,
	type TApplicationRecompileCvInput,
	type TApplicationStatus,
	type TApplicationUpdateCvInput,
	type TApplicationUpdateStatusInput,
} from "@app/schemas";
import {
	type Query,
	type UseMutationResult,
	useMutation,
	useQueryClient,
} from "@tanstack/solid-query";
import { type Accessor, getOwner, isDisposed } from "solid-js";
import { toast } from "solid-sonner";
import type { z } from "zod";
import { client, orpc } from "#/libs/orpc/client.ts";
import {
	invalidateKeys,
	useProcedureMutation,
} from "#/libs/orpc/procedure-mutation.ts";
import {
	procedureQueryOptions,
	type TProcedureQueryOptions,
	useLoadedData,
} from "#/libs/orpc/procedure-query.ts";
import { toastError } from "#/libs/orpc/toast-error.ts";
import {
	APPLICATION_MESSAGE,
	APPLICATION_POLL_INTERVAL_MS,
} from "#/routes/_authenticated/applications/_constants/application-constants.ts";

const applicationKeys = (): readonly (readonly unknown[])[] => [
	orpc.application.key(),
];

const isPollingApplicationStatus = (status: TApplicationStatus): boolean => {
	const isQueued = status === APPLICATION_STATUS.QUEUED;
	const isProcessing = status === APPLICATION_STATUS.PROCESSING;
	return isQueued || isProcessing;
};

const listPollInterval = (
	query: Query<TApplicationList, Error, TApplicationList, readonly unknown[]>,
): number | false => {
	const data = query.state.data;
	const isMissingData = !data;
	if (isMissingData) {
		return false;
	}
	const hasPendingItem = data.items.some((item) =>
		isPollingApplicationStatus(item.status),
	);
	return hasPendingItem ? APPLICATION_POLL_INTERVAL_MS : false;
};

const detailPollInterval = (
	query: Query<TApplication, Error, TApplication, readonly unknown[]>,
): number | false => {
	const data = query.state.data;
	const isMissingData = !data;
	if (isMissingData) {
		return false;
	}
	const isAppPolling = isPollingApplicationStatus(data.status);
	const isCvPolling = data.cv?.status === APPLICATION_CV_STATUS.PROCESSING;
	const shouldPoll = isAppPolling || isCvPolling;
	return shouldPoll ? APPLICATION_POLL_INTERVAL_MS : false;
};

export const applicationListOptions = (
	input: TApplicationListInput,
): TProcedureQueryOptions<TApplicationList, Error> => {
	const queryKey = orpc.application.list.queryKey({ input });
	return orpc.application.list.queryOptions({
		input,
		queryKey,
		refetchInterval: listPollInterval,
	});
};

export const applicationGetOptions = (
	id: string,
): TProcedureQueryOptions<TApplication, Error> => {
	const input: TApplicationIdInput = { id };
	const queryKey = orpc.application.get.queryKey({ input });
	return orpc.application.get.queryOptions({
		input,
		queryKey,
		refetchInterval: detailPollInterval,
	});
};

export const applicationNotesOptions = (
	applicationId: string,
): TProcedureQueryOptions<TApplicationNotesList, Error> =>
	procedureQueryOptions(orpc.application.notesList, { applicationId });

export const useApplicationList = (
	input: Accessor<TApplicationListInput>,
): Accessor<TApplicationList> =>
	useLoadedData(() => {
		const params = input();
		return applicationListOptions(params);
	});

export const useApplicationGet = (
	id: Accessor<string>,
): Accessor<TApplication> =>
	useLoadedData(() => {
		const applicationId = id();
		return applicationGetOptions(applicationId);
	});

export const useApplicationNotes = (
	applicationId: Accessor<string>,
): Accessor<TApplicationNotesList> =>
	useLoadedData(() => {
		const id = applicationId();
		return applicationNotesOptions(id);
	});

export const useApplicationCreateManual = (
	onDone?: (application: TApplication) => void,
): UseMutationResult<TApplication, Error, TApplicationCreateManualInput> => {
	const queryClient = useQueryClient();
	const owner = getOwner();

	return useMutation(() =>
		orpc.application.createManual.mutationOptions({
			mutationKey: orpc.application.createManual.mutationKey(),
			onSuccess: async (created): Promise<void> => {
				toast.success(APPLICATION_MESSAGE.MANUAL_QUEUED);
				const keys = applicationKeys();
				await invalidateKeys(queryClient, keys);
				const isMounted = owner === null || !isDisposed(owner);
				const hasDone = !!onDone;
				const shouldRunDone = isMounted && hasDone;
				const isReadyToCallDone = shouldRunDone;
				if (isReadyToCallDone) {
					onDone(created);
				}
			},
			onError: toastError,
		}),
	);
};

export const useApplicationUpdateStatus = (
	onDone?: () => void,
): UseMutationResult<TApplication, Error, TApplicationUpdateStatusInput> =>
	useProcedureMutation(orpc.application.updateStatus, {
		message: APPLICATION_MESSAGE.STATUS_UPDATED,
		invalidates: applicationKeys(),
		onDone,
	});

export const useApplicationUpdateCv = (
	onDone?: () => void,
): UseMutationResult<TApplication, Error, TApplicationUpdateCvInput> =>
	useProcedureMutation(orpc.application.updateCv, {
		message: APPLICATION_MESSAGE.CV_SAVED,
		invalidates: applicationKeys(),
		onDone,
	});

export const useApplicationRecompileCv = (
	onDone?: () => void,
): UseMutationResult<TApplication, Error, TApplicationRecompileCvInput> =>
	useProcedureMutation(orpc.application.recompileCv, {
		message: APPLICATION_MESSAGE.CV_RECOMPILED,
		invalidates: applicationKeys(),
		onDone,
	});

export const useApplicationGetCvPdf = (
	onDone?: (output: TApplicationCvPdfOutput) => void,
): UseMutationResult<TApplicationCvPdfOutput, Error, TApplicationIdInput> => {
	const owner = getOwner();

	return useMutation(() => ({
		mutationKey: orpc.application.getCvPdf.mutationKey(),
		mutationFn: (
			input: TApplicationIdInput,
		): Promise<TApplicationCvPdfOutput> => client.application.getCvPdf(input),
		onSuccess: (output: TApplicationCvPdfOutput): void => {
			const isMounted = owner === null || !isDisposed(owner);
			const hasDone = !!onDone;
			const isReadyToCallDone = isMounted && hasDone;
			if (isReadyToCallDone) {
				onDone(output);
			}
		},
		onError: toastError,
	}));
};

export const useApplicationRemove = (
	onDone?: () => void,
): UseMutationResult<TApplicationIdInput, Error, TApplicationIdInput> =>
	useProcedureMutation(orpc.application.remove, {
		message: APPLICATION_MESSAGE.DELETED,
		invalidates: applicationKeys(),
		onDone,
	});

export const useApplicationAddNote = (
	onDone?: () => void,
): UseMutationResult<
	TApplicationNote,
	Error,
	z.input<typeof applicationAddNoteInputSchema>
> =>
	useProcedureMutation(orpc.application.addNote, {
		message: APPLICATION_MESSAGE.NOTE_ADDED,
		invalidates: applicationKeys(),
		onDone,
	});

export const useApplicationDeleteNote = (
	onDone?: () => void,
): UseMutationResult<
	TApplicationDeleteNoteOutput,
	Error,
	TApplicationDeleteNoteInput
> =>
	useProcedureMutation(orpc.application.deleteNote, {
		message: APPLICATION_MESSAGE.NOTE_DELETED,
		invalidates: applicationKeys(),
		onDone,
	});
