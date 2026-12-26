import type {
	TApplicationCvPdfOutput,
	TApplicationIdInput,
} from "@app/schemas";
import { Effect } from "effect";
import {
	APPLICATION_ERROR_MESSAGE,
	APPLICATION_LOG_EVENT,
	ApplicationRepo,
	type TApplicationRepoId,
} from "#/application/domain/application.ts";
import { logger } from "#/platform/observability/logger.ts";
import {
	StorageService,
	type TStorageServiceId,
} from "#/platform/storage/storage-service.ts";
import { type EDatabase, EInternal, ENotFound } from "#/shared/errors.ts";

export const applicationGetCvPdf = Effect.fn("applicationGetCvPdf")(function* (
	userId: string,
	input: TApplicationIdInput,
): Effect.fn.Return<
	TApplicationCvPdfOutput,
	ENotFound | EDatabase | EInternal,
	TApplicationRepoId | TStorageServiceId
> {
	const applicationRepo = yield* ApplicationRepo;
	const existing = yield* applicationRepo.findByIdAndUserId(input.id, userId);
	const isMissing = !existing;
	if (isMissing) {
		const notFoundError = new ENotFound({
			message: APPLICATION_ERROR_MESSAGE.NOT_FOUND,
		});
		return yield* notFoundError;
	}

	const pdfFilePath = existing.cv?.pdfFilePath;
	const isPdfMissing = !pdfFilePath;
	if (isPdfMissing) {
		const pdfNotFoundError = new ENotFound({
			message: APPLICATION_ERROR_MESSAGE.CV_PDF_NOT_FOUND,
		});
		return yield* pdfNotFoundError;
	}

	const storageService = yield* StorageService;
	const signedUrl = yield* Effect.tryPromise({
		try: () => storageService.storage.getUrl(pdfFilePath),
		catch: (cause) => {
			const logMeta = {
				err: cause,
				applicationId: existing.id,
				pdfFilePath,
			};
			logger.error(logMeta, APPLICATION_LOG_EVENT.CV_PDF_URL_FAILED);
			return new EInternal({ cause });
		},
	});

	return {
		url: signedUrl,
		pdfFilePath,
	};
});
