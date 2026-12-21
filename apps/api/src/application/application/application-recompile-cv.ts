import { createTexCompiler, renderCvTex } from "@app/cv-renderer";
import {
	APPLICATION_CV_STATUS,
	type TApplication,
	type TApplicationRecompileCvInput,
	type TCvContent,
	type TCvTemplateKey,
} from "@app/schemas";
import { Effect } from "effect";
import { toApplicationDto } from "#/application/application/to-application-dto.ts";
import {
	APPLICATION_ERROR_MESSAGE,
	APPLICATION_LOG_EVENT,
	APPLICATION_MIME_TYPE,
	APPLICATION_STORAGE_SEGMENT,
	ApplicationRepo,
	type TApplicationRepo,
	type TApplicationRepoId,
} from "#/application/domain/application.ts";
import { CvTemplateRepo, type TCvTemplateRepoId } from "#/cv-template/index.ts";
import { logger } from "#/platform/observability/logger.ts";
import {
	StorageService,
	type TStorageServiceId,
} from "#/platform/storage/storage-service.ts";
import {
	EBadRequest,
	type EDatabase,
	ENotFound,
	EStorage,
} from "#/shared/errors.ts";

export type TRecompileCvDeps = {
	readonly renderTex?: (
		templateKey: TCvTemplateKey,
		content: TCvContent,
	) => string;
	readonly compilePdf?: (texSource: string) => Promise<Buffer>;
};

export type TApplicationRecompileCvParams = {
	readonly userId: string;
	readonly input: TApplicationRecompileCvInput;
	readonly deps?: TRecompileCvDeps;
};

const defaultCompilePdf = (texSource: string): Promise<Buffer> => {
	const compiler = createTexCompiler();
	return compiler.compileTexToPdf(texSource);
};

const extractErrorMessage = (cause: unknown): string => {
	const isErrorInstance = cause instanceof Error;
	return isErrorInstance ? cause.message : String(cause);
};

const markCvFailed = (params: {
	readonly applicationRepo: TApplicationRepo;
	readonly applicationId: string;
	readonly errorMessage: string;
}): Effect.Effect<void, never> =>
	params.applicationRepo
		.updateCvStatus({
			applicationId: params.applicationId,
			status: APPLICATION_CV_STATUS.FAILED,
			errorMessage: params.errorMessage,
		})
		.pipe(
			Effect.asVoid,
			Effect.catch((statusCause) => {
				const logMeta = {
					err: statusCause,
					applicationId: params.applicationId,
					errorMessage: params.errorMessage,
				};
				logger.error(logMeta, APPLICATION_LOG_EVENT.CV_COMPILE_FAILED);
				return Effect.void;
			}),
		);

export const applicationRecompileCv = Effect.fn("applicationRecompileCv")(
	function* (
		params: TApplicationRecompileCvParams,
	): Effect.fn.Return<
		TApplication,
		ENotFound | EBadRequest | EDatabase | EStorage,
		TApplicationRepoId | TCvTemplateRepoId | TStorageServiceId
	> {
		const { userId, input, deps } = params;
		const applicationRepo = yield* ApplicationRepo;
		const existing = yield* applicationRepo.findByIdAndUserId(input.id, userId);
		const isMissing = !existing;
		if (isMissing) {
			const notFoundError = new ENotFound({
				message: APPLICATION_ERROR_MESSAGE.NOT_FOUND,
			});
			return yield* notFoundError;
		}

		const existingCv = existing.cv;
		const isCvMissing = !existingCv;
		if (isCvMissing) {
			const missingContentError = new EBadRequest({
				message: APPLICATION_ERROR_MESSAGE.CV_CONTENT_MISSING,
			});
			return yield* missingContentError;
		}

		const targetTemplateId = input.cvTemplateId ?? existingCv.templateId;
		const cvTemplateRepo = yield* CvTemplateRepo;
		const templateRow = yield* cvTemplateRepo.findById(targetTemplateId);
		const isTemplateMissing = !templateRow;
		if (isTemplateMissing) {
			const templateNotFoundError = new ENotFound({
				message: APPLICATION_ERROR_MESSAGE.TEMPLATE_NOT_FOUND,
			});
			return yield* templateNotFoundError;
		}

		const renderTex = deps?.renderTex ?? renderCvTex;
		const compilePdf = deps?.compilePdf ?? defaultCompilePdf;
		const templateKey = templateRow.key as TCvTemplateKey;

		const renderEffect = Effect.try({
			try: () => renderTex(templateKey, existingCv.content),
			catch: (cause) => {
				const logMeta = {
					err: cause,
					applicationId: existing.id,
					templateKey,
				};
				logger.error(logMeta, APPLICATION_LOG_EVENT.CV_RENDER_FAILED);
				const errorMessage = extractErrorMessage(cause);
				return new EBadRequest({ message: errorMessage });
			},
		});
		const texSource = yield* renderEffect.pipe(
			Effect.catch((renderError) =>
				Effect.gen(function* () {
					yield* markCvFailed({
						applicationRepo,
						applicationId: existing.id,
						errorMessage: renderError.message,
					});
					return yield* Effect.fail(renderError);
				}),
			),
		);

		const compileEffect = Effect.tryPromise({
			try: () => compilePdf(texSource),
			catch: (cause) => {
				const logMeta = {
					err: cause,
					applicationId: existing.id,
					templateKey,
				};
				logger.error(logMeta, APPLICATION_LOG_EVENT.CV_COMPILE_FAILED);
				const errorMessage = extractErrorMessage(cause);
				return new EBadRequest({ message: errorMessage });
			},
		});
		const pdfBuffer = yield* compileEffect.pipe(
			Effect.catch((compileError) =>
				Effect.gen(function* () {
					yield* markCvFailed({
						applicationRepo,
						applicationId: existing.id,
						errorMessage: compileError.message,
					});
					return yield* Effect.fail(compileError);
				}),
			),
		);

		const storageService = yield* StorageService;
		const timestamp = Date.now();
		const pdfFilePath = `${APPLICATION_STORAGE_SEGMENT.ROOT}/${userId}/${existing.id}/${APPLICATION_STORAGE_SEGMENT.CV_PREFIX}-${timestamp}${APPLICATION_STORAGE_SEGMENT.PDF_EXTENSION}`;
		const pdfBytes = new Uint8Array(pdfBuffer);

		const uploadEffect = Effect.tryPromise({
			try: () =>
				storageService.storage.put(
					pdfFilePath,
					pdfBytes,
					APPLICATION_MIME_TYPE.PDF,
				),
			catch: (cause) => {
				const logMeta = {
					err: cause,
					applicationId: existing.id,
					pdfFilePath,
				};
				logger.error(logMeta, APPLICATION_LOG_EVENT.CV_UPLOAD_FAILED);
				return new EStorage({ cause });
			},
		});
		yield* uploadEffect.pipe(
			Effect.catch((storageError) =>
				Effect.gen(function* () {
					const uploadMessage = extractErrorMessage(storageError.cause);
					yield* markCvFailed({
						applicationRepo,
						applicationId: existing.id,
						errorMessage: uploadMessage,
					});
					return yield* Effect.fail(storageError);
				}),
			),
		);

		const updatedCv = yield* applicationRepo.updateCvPaths({
			applicationId: existing.id,
			templateId: templateRow.id,
			texFilePath: null,
			pdfFilePath,
			status: APPLICATION_CV_STATUS.READY,
		});
		const isCvUpdateMissing = !updatedCv;
		if (isCvUpdateMissing) {
			const notFoundError = new ENotFound({
				message: APPLICATION_ERROR_MESSAGE.NOT_FOUND,
			});
			return yield* notFoundError;
		}

		const refreshed = yield* applicationRepo.findByIdAndUserId(
			existing.id,
			userId,
		);
		const finalRecord = refreshed ?? { ...existing, cv: updatedCv };
		return toApplicationDto(finalRecord);
	},
);
