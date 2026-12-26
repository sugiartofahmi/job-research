import { buildAiProvider, MIME_TYPE } from "@app/ai";
import {
	CREDIT_COST,
	CREDIT_REFERENCE_TYPE,
	CREDIT_TRANSACTION_CATEGORY,
	CREDIT_TRANSACTION_TYPE,
	cvContentSchema,
	type TCvContent,
} from "@app/schemas";
import { Effect } from "effect";
import { CreditRepo, type TCreditRepoId } from "#/credit/index.ts";
import { env } from "#/platform/config/env.ts";
import { geminiApiKeysResolve } from "#/platform/config/env-parsers.ts";
import { logger } from "#/platform/observability/logger.ts";
import {
	StorageService,
	type TStorageServiceId,
} from "#/platform/storage/storage-service.ts";
import { toCvContentDto } from "#/profile/application/to-profile-dto.ts";
import { ProfileRepo, type TProfileRepoId } from "#/profile/domain/profile.ts";
import {
	EBadRequest,
	type EConflict,
	type EDatabase,
	EInternal,
} from "#/shared/errors.ts";

export const PARSE_CV_CREDIT_COST = CREDIT_COST.PARSE_CV;

const CV_PARSE_SYSTEM_PROMPT =
	"Extract resume/CV data accurately into the structured CV content schema without fabricating information.";
const CV_PARSE_USER_PROMPT =
	"Parse the attached PDF resume into the structured CV content JSON.";

const withCreditRefund = <A, E, R>(
	effect: Effect.Effect<A, E, R>,
	refund: () => Effect.Effect<unknown, EDatabase>,
): Effect.Effect<A, E | EDatabase, R> => {
	const handleFailure = (error: E) =>
		Effect.gen(function* () {
			yield* refund();
			return yield* Effect.fail(error);
		});
	return Effect.catch(effect, handleFailure);
};

export const profileParseCv = (
	userId: string,
	base64Pdf: string,
): Effect.Effect<
	TCvContent,
	EBadRequest | EDatabase | EConflict | EInternal,
	TProfileRepoId | TCreditRepoId | TStorageServiceId
> =>
	Effect.gen(function* () {
		const apiKeys = geminiApiKeysResolve(
			env.GEMINI_API_KEY,
			env.GEMINI_API_KEYS,
		);
		const primaryApiKey = apiKeys[0];
		const isApiKeyMissing = !primaryApiKey;
		if (isApiKeyMissing) {
			const cause = new Error("Gemini API key is not configured");
			logger.error({ err: cause }, "profile.parse_cv.missing_api_key");
			const internalError = new EInternal({ cause });
			return yield* internalError;
		}

		const creditRepo = yield* CreditRepo;
		const storageService = yield* StorageService;
		const profileRepo = yield* ProfileRepo;

		const creditAccount = yield* creditRepo.findAccountByUserId(userId);
		const isAccountMissing = creditAccount === null;
		if (isAccountMissing) {
			const missingAccountError = new EBadRequest({
				message: "Credit account not found",
			});
			return yield* missingAccountError;
		}

		const deductedAccount = yield* creditRepo.atomicDeductBalance(
			userId,
			PARSE_CV_CREDIT_COST,
		);
		const isDeductionFailed = deductedAccount === null;
		if (isDeductionFailed) {
			const insufficientError = new EBadRequest({
				message: "Insufficient credits",
			});
			return yield* insufficientError;
		}

		const refundBalance = () =>
			creditRepo.atomicAddBalance(userId, PARSE_CV_CREDIT_COST);

		const operationId = crypto.randomUUID();
		const transactionEffect = creditRepo.insertTransaction({
			creditId: deductedAccount.id,
			userId,
			type: CREDIT_TRANSACTION_TYPE.DEBIT,
			amount: PARSE_CV_CREDIT_COST,
			balanceAfter: deductedAccount.balance,
			category: CREDIT_TRANSACTION_CATEGORY.PARSE_CV,
			referenceType: CREDIT_REFERENCE_TYPE.PROFILE,
			referenceId: operationId,
			createdBy: null,
		});
		yield* withCreditRefund(transactionEffect, refundBalance);

		const sourceFilePath = `profiles/${userId}/source-${Date.now()}.pdf`;
		const pdfBuffer = Buffer.from(base64Pdf, "base64");
		const pdfBytes = new Uint8Array(pdfBuffer);

		const uploadEffect = Effect.tryPromise({
			try: () =>
				storageService.storage.put(sourceFilePath, pdfBytes, MIME_TYPE.PDF),
			catch: (cause) => {
				const logMeta = {
					err: cause,
					userId,
					sourceFilePath,
				};
				logger.error(logMeta, "profile.parse_cv.storage_upload_failed");
				return new EInternal({ cause });
			},
		});
		yield* withCreditRefund(uploadEffect, refundBalance);

		const aiProvider = buildAiProvider({
			gemini: {
				apiKey: primaryApiKey,
				apiKeys,
			},
		});

		const aiEffect = Effect.tryPromise({
			try: () =>
				aiProvider.generateStructured({
					schema: cvContentSchema,
					systemPrompt: CV_PARSE_SYSTEM_PROMPT,
					userPrompt: CV_PARSE_USER_PROMPT,
					document: {
						data: pdfBuffer,
						mimeType: MIME_TYPE.PDF,
					},
				}),
			catch: (cause) => {
				const logMeta = {
					err: cause,
					userId,
				};
				logger.error(logMeta, "profile.parse_cv.ai_parse_failed");
				return new EInternal({ cause });
			},
		});
		const aiResult = yield* withCreditRefund(aiEffect, refundBalance);

		const parsedCvData: TCvContent = aiResult.data;
		const savedRecord = yield* profileRepo.upsertByUserId(userId, {
			...parsedCvData,
			sourcePdfFilePath: sourceFilePath,
		});

		return toCvContentDto(savedRecord);
	});
