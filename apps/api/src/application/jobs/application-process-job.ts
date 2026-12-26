import { AI_ERROR_CODE, AiError } from "@app/ai";
import type { TCacheClient } from "@app/cache";
import { createTexCompiler, renderCvTex } from "@app/cv-renderer";
import type { TLogger } from "@app/logger";
import { JOB_RETRY_DEFAULT } from "@app/queue";
import {
	APPLICATION_CV_STATUS,
	APPLICATION_STATUS,
	CREDIT_COST,
	CREDIT_REFERENCE_TYPE,
	CV_TEMPLATE_KEY,
	type TCvContent,
	type TCvTemplateKey,
} from "@app/schemas";
import {
	buildScraperService,
	PAGE_CLASSIFICATION,
	type TCamoufoxClientOptions,
	type TScraperService,
} from "@app/scraper";
import { STORAGE_CONTENT_TYPE } from "@app/storage";
import { Effect } from "effect";
import {
	makeExtractJobPosting,
	type TExtractJobPostingFn,
} from "#/application/application/application-extract-job-posting.ts";
import {
	createApplicationAiProvider,
	makeGenerateCvAndEmail,
	type TGenerateCvAndEmailFn,
} from "#/application/application/application-generate-cv-and-email.ts";
import {
	ApplicationRepo,
	type TApplicationRecord,
	type TApplicationRepoId,
} from "#/application/domain/application.ts";
import { creditRefund, type TCreditRepoId } from "#/credit/index.ts";
import { CvTemplateRepo, type TCvTemplateRepoId } from "#/cv-template/index.ts";
import { env } from "#/platform/config/env.ts";
import { logger } from "#/platform/observability/logger.ts";
import {
	StorageService,
	type TStorageServiceId,
} from "#/platform/storage/storage-service.ts";
import {
	ProfileRepo,
	type TProfileRecord,
	type TProfileRepoId,
} from "#/profile/index.ts";

export type TApplicationProcessServices =
	| TApplicationRepoId
	| TProfileRepoId
	| TCvTemplateRepoId
	| TCreditRepoId
	| TStorageServiceId;

export type TRenderCvTexFn = (
	templateKey: TCvTemplateKey,
	content: TCvContent,
) => string;

export type TApplicationProcessLogger = Pick<TLogger, "info" | "error">;

export type TApplicationProcessDeps = {
	readonly scraper: Pick<TScraperService, "scrapePage">;
	readonly extractJobPosting: TExtractJobPostingFn;
	readonly generateCvAndEmail: TGenerateCvAndEmailFn;
	readonly compileTexToPdf: (texSource: string) => Promise<Buffer>;
	readonly renderCvTex?: TRenderCvTexFn;
	readonly logger?: TApplicationProcessLogger;
	readonly attempt?: number;
	readonly maxAttempts?: number;
};

export type TApplicationProcessJobDeps = {
	readonly scraper: Pick<TScraperService, "scrapePage">;
	readonly extractJobPosting?: TExtractJobPostingFn;
	readonly generateCvAndEmail?: TGenerateCvAndEmailFn;
	readonly compileTexToPdf?: (texSource: string) => Promise<Buffer>;
	readonly renderCvTex?: TRenderCvTexFn;
	readonly logger?: TApplicationProcessLogger;
	readonly attempt?: number;
	readonly maxAttempts?: number;
};

const toProfileCvContent = (profile: TProfileRecord): TCvContent => ({
	fullName: profile.fullName,
	headline: profile.headline,
	email: profile.email,
	phone: profile.phone,
	location: profile.location,
	links: profile.links,
	summary: profile.summary,
	skills: profile.skills,
	experiences: profile.experiences,
	projects: profile.projects,
	education: profile.education,
	awards: profile.awards,
	certifications: profile.certifications,
});

const findJobPostingJsonLd = (
	items: readonly Record<string, unknown>[],
): unknown => {
	for (const item of items) {
		const rawType = item["@type"];
		const isStringMatch = rawType === "JobPosting";
		const isArrayType = Array.isArray(rawType);
		const hasJobPostingItem = isArrayType && rawType.includes("JobPosting");
		const isJobPosting = isStringMatch || hasJobPostingItem;
		if (isJobPosting) {
			return item;
		}
	}

	const hasItems = items.length > 0;
	if (hasItems) {
		return items[0];
	}

	return undefined;
};

const resolveTemplateKey = (rawKey: string): TCvTemplateKey => {
	const isGeneralAts = rawKey === CV_TEMPLATE_KEY.GENERAL_ATS;
	if (isGeneralAts) {
		return CV_TEMPLATE_KEY.GENERAL_ATS;
	}
	throw new Error(`Unsupported CV template key: ${rawKey}`);
};

type TFailAndRefundInput = {
	readonly applicationId: string;
	readonly userId: string;
	readonly failureMessage: string;
	readonly hasUpsertedCv: boolean;
	readonly log: TApplicationProcessLogger;
};

const failAndRefund = (
	input: TFailAndRefundInput,
): Effect.Effect<void, never, TApplicationRepoId | TCreditRepoId> =>
	Effect.gen(function* () {
		const applicationRepo = yield* ApplicationRepo;

		if (input.hasUpsertedCv) {
			const cvStatusEffect = applicationRepo.updateCvStatus({
				applicationId: input.applicationId,
				status: APPLICATION_CV_STATUS.FAILED,
				errorMessage: input.failureMessage,
			});
			const handledCvStatus = Effect.catch(cvStatusEffect, (cvStatusError) => {
				const logMeta = {
					err: cvStatusError,
					applicationId: input.applicationId,
				};
				input.log.error(logMeta, "application.cv_status_failed.error");
				return Effect.succeed(null);
			});
			yield* handledCvStatus;
		}

		const markFailedEffect = applicationRepo.markFailed(
			input.applicationId,
			input.failureMessage,
		);
		const handledMarkFailed = Effect.catch(
			markFailedEffect,
			(markFailedError) => {
				const logMeta = {
					err: markFailedError,
					applicationId: input.applicationId,
				};
				input.log.error(logMeta, "application.mark_failed.error");
				return Effect.succeed(null);
			},
		);
		yield* handledMarkFailed;

		const refundInput = {
			userId: input.userId,
			amount: CREDIT_COST.APPLICATION_PROCESS,
			referenceType: CREDIT_REFERENCE_TYPE.APPLICATION,
			referenceId: input.applicationId,
		};
		const refundEffect = creditRefund(refundInput);
		const handledRefund = Effect.catch(refundEffect, (refundError) => {
			const logMeta = {
				err: refundError,
				applicationId: input.applicationId,
				userId: input.userId,
			};
			input.log.error(logMeta, "application.credit_refund.error");
			return Effect.succeed(null);
		});
		yield* handledRefund;
	});

export const createApplicationScraper = (
	cacheClient: TCacheClient,
): TScraperService => {
	const executablePath = env.SCRAPER_BROWSER_PATH;
	const hasExecutablePath = !!executablePath;
	const camoufox: TCamoufoxClientOptions = hasExecutablePath
		? { executablePath }
		: {};

	return buildScraperService({
		cacheClient,
		logger,
		camoufox,
	});
};

const DEFAULT_JOB_ATTEMPT = 1;
const TRANSIENT_AI_HTTP_STATUSES = new Set([429, 502, 503, 504]);

const isTransientAiError = (cause: unknown): cause is AiError => {
	const isAiError = cause instanceof AiError;
	if (!isAiError) {
		return false;
	}
	const isRateLimited = cause.code === AI_ERROR_CODE.RATE_LIMITED;
	const isTimeout = cause.code === AI_ERROR_CODE.TIMEOUT;
	const statusCode = cause.statusCode;
	const hasStatusCode = statusCode !== undefined;
	const isTransientStatus =
		hasStatusCode && TRANSIENT_AI_HTTP_STATUSES.has(statusCode);
	return isRateLimited || isTimeout || isTransientStatus;
};

type TClaimApplicationInput = {
	readonly applicationId: string;
	readonly isRetryAttempt: boolean;
	readonly log: TApplicationProcessLogger;
};

type TClaimApplicationResult =
	| { readonly ok: true; readonly claimed: TApplicationRecord | null }
	| { readonly ok: false; readonly claimed: null };

const claimOrFindApplication = (
	input: TClaimApplicationInput,
): Effect.Effect<TClaimApplicationResult, never, TApplicationRepoId> =>
	Effect.gen(function* () {
		const applicationRepo = yield* ApplicationRepo;
		const claimEffect = applicationRepo.markProcessing(input.applicationId);
		const mappedClaim = Effect.map(claimEffect, (claimed) => ({
			ok: true as const,
			claimed,
		}));
		const handledClaim = Effect.catch(mappedClaim, (cause) => {
			const logMeta = { err: cause, applicationId: input.applicationId };
			input.log.error(logMeta, "application.claim.failed");
			return Effect.succeed({ ok: false as const, claimed: null });
		});
		const claimResult = yield* handledClaim;

		const isClaimFailed = !claimResult.ok;
		if (isClaimFailed) {
			return claimResult;
		}

		const hasClaimed = !!claimResult.claimed;
		if (hasClaimed) {
			return claimResult;
		}

		const isInitialAttempt = !input.isRetryAttempt;
		if (isInitialAttempt) {
			return { ok: true as const, claimed: null };
		}

		const findEffect = applicationRepo.findById(input.applicationId);
		const mappedFind = Effect.map(findEffect, (found) => ({
			ok: true as const,
			found,
		}));
		const handledFind = Effect.catch(mappedFind, (cause) => {
			const logMeta = { err: cause, applicationId: input.applicationId };
			input.log.error(logMeta, "application.claim.failed");
			return Effect.succeed({ ok: false as const, found: null });
		});
		const findResult = yield* handledFind;
		const isFindFailed = !findResult.ok;
		if (isFindFailed) {
			return { ok: false as const, claimed: null };
		}

		const existingRecord = findResult.found;
		const isExistingStatusProcessing =
			existingRecord?.status === APPLICATION_STATUS.PROCESSING;
		const isExistingProcessing = !!existingRecord && isExistingStatusProcessing;
		return {
			ok: true as const,
			claimed: isExistingProcessing ? existingRecord : null,
		};
	});

export const applicationProcessExecute = (
	applicationId: string,
	deps: TApplicationProcessDeps,
): Effect.Effect<void, AiError, TApplicationProcessServices> =>
	Effect.gen(function* () {
		const log = deps.logger ?? logger;
		const attempt = deps.attempt ?? DEFAULT_JOB_ATTEMPT;
		const maxAttempts = deps.maxAttempts ?? JOB_RETRY_DEFAULT.maxAttempts;
		const isRetryAttempt = attempt > DEFAULT_JOB_ATTEMPT;
		const applicationRepo = yield* ApplicationRepo;

		const claimResult = yield* claimOrFindApplication({
			applicationId,
			isRetryAttempt,
			log,
		});

		const isClaimFailed = !claimResult.ok;
		if (isClaimFailed) {
			return;
		}

		const claimed = claimResult.claimed;
		const isClaimMissing = !claimed;
		if (isClaimMissing) {
			log.info({ applicationId }, "application.process.skipped_unclaimed");
			return;
		}

		const userId = claimed.userId;
		const jobUrl = claimed.jobUrl;
		const state = { hasUpsertedCv: false };

		const processEffect = Effect.gen(function* () {
			const profileRepo = yield* ProfileRepo;
			const cvTemplateRepo = yield* CvTemplateRepo;
			const storageService = yield* StorageService;

			const profile = yield* profileRepo.findByUserId(userId);
			const isProfileMissing = !profile;
			if (isProfileMissing) {
				const missingProfileError = new Error("Candidate profile not found");
				return yield* Effect.fail(missingProfileError);
			}

			const template = yield* cvTemplateRepo.findByKey(
				CV_TEMPLATE_KEY.GENERAL_ATS,
			);
			const isTemplateMissing = !template;
			if (isTemplateMissing) {
				const missingTemplateError = new Error("Default CV template not found");
				return yield* Effect.fail(missingTemplateError);
			}

			const scrapeResult = yield* Effect.tryPromise({
				try: () => deps.scraper.scrapePage(jobUrl),
				catch: (cause) => cause,
			});

			const isUnsuccessfulPage =
				scrapeResult.classification.status !== PAGE_CLASSIFICATION.SUCCESS;
			if (isUnsuccessfulPage) {
				const failureMessage = `Page scrape unsuccessful (${scrapeResult.classification.status}): ${scrapeResult.classification.reason}`;
				const logMeta = {
					applicationId,
					status: scrapeResult.classification.status,
					reason: scrapeResult.classification.reason,
				};
				log.error(logMeta, "application.scrape.unsuccessful");
				yield* failAndRefund({
					applicationId,
					userId,
					failureMessage,
					hasUpsertedCv: state.hasUpsertedCv,
					log,
				});
				return;
			}

			const hasFinalUrl = scrapeResult.finalUrl.length > 0;
			const resolvedJobUrl = hasFinalUrl ? scrapeResult.finalUrl : jobUrl;
			const jobPostingJsonLd = findJobPostingJsonLd(
				scrapeResult.normalized.jsonLdItems,
			);

			const extractInput = {
				jobUrl: resolvedJobUrl,
				pageTitle: scrapeResult.normalized.pageTitle,
				markdown: scrapeResult.normalized.markdown,
				mailtoLinks: scrapeResult.normalized.mailtoLinks,
				jobPostingJsonLd,
			};
			const extractResult = yield* Effect.tryPromise({
				try: () => deps.extractJobPosting(extractInput),
				catch: (cause) => cause,
			});

			const profileContent = toProfileCvContent(profile);
			const generateInput = {
				profile: profileContent,
				job: extractResult.job,
			};
			const generateResult = yield* Effect.tryPromise({
				try: () => deps.generateCvAndEmail(generateInput),
				catch: (cause) => cause,
			});

			const generated = generateResult.generated;
			yield* applicationRepo.upsertCv({
				applicationId,
				userId,
				templateId: template.id,
				content: generated.cvContent,
				texFilePath: null,
				pdfFilePath: null,
				status: APPLICATION_CV_STATUS.PROCESSING,
				errorMessage: null,
			});
			state.hasUpsertedCv = true;

			const renderTex = deps.renderCvTex ?? renderCvTex;
			const templateKey = yield* Effect.try({
				try: () => resolveTemplateKey(template.key),
				catch: (cause) => cause,
			});
			const texSource = yield* Effect.try({
				try: () => renderTex(templateKey, generated.cvContent),
				catch: (cause) => cause,
			});

			const pdfBuffer = yield* Effect.tryPromise({
				try: () => deps.compileTexToPdf(texSource),
				catch: (cause) => cause,
			});

			const pdfFilePath = `applications/${userId}/${applicationId}/cv.pdf`;
			const pdfBytes = new Uint8Array(pdfBuffer);
			yield* Effect.tryPromise({
				try: () =>
					storageService.storage.put(
						pdfFilePath,
						pdfBytes,
						STORAGE_CONTENT_TYPE.PDF,
					),
				catch: (cause) => cause,
			});

			yield* applicationRepo.updateCvPaths({
				applicationId,
				templateId: template.id,
				texFilePath: null,
				pdfFilePath,
				status: APPLICATION_CV_STATUS.READY,
			});

			yield* applicationRepo.markCompleted(applicationId, {
				jobTitle: extractResult.job.jobTitle,
				companyName: extractResult.job.companyName,
				location: extractResult.job.location,
				salaryMin: extractResult.job.salaryMin,
				salaryMax: extractResult.job.salaryMax,
				salaryCurrency: extractResult.job.salaryCurrency,
				jobSummary: extractResult.job.jobSummary,
				applyType: extractResult.job.applyType,
				applyUrl: extractResult.job.applyUrl,
				emailTo: extractResult.job.emailTo,
				emailSubject: generated.emailSubject,
				emailBody: generated.emailBody,
			});
		});

		const recoverFromFailure = (
			cause: unknown,
		): Effect.Effect<void, AiError, TApplicationRepoId | TCreditRepoId> => {
			const hasRemainingAttempts = attempt < maxAttempts;
			const isTransient = isTransientAiError(cause);
			const shouldRetry = isTransient && hasRemainingAttempts;
			if (shouldRetry) {
				const retryMeta = {
					err: cause,
					applicationId,
					attempt,
					maxAttempts,
				};
				log.error(retryMeta, "application.process.transient_retry");
				return Effect.fail(cause);
			}

			const logMeta = { err: cause, applicationId };
			log.error(logMeta, "application.process.failed");
			const failureMessage =
				"Processing failed due to a temporary service issue. Your credit has been refunded.";
			return failAndRefund({
				applicationId,
				userId,
				failureMessage,
				hasUpsertedCv: state.hasUpsertedCv,
				log,
			});
		};

		const caughtError = Effect.catch(processEffect, recoverFromFailure);
		const caughtDefect = Effect.catchDefect(caughtError, recoverFromFailure);
		yield* caughtDefect;
	});

const resolveAiTasks = (
	deps: TApplicationProcessJobDeps,
): {
	readonly extractJobPosting: TExtractJobPostingFn;
	readonly generateCvAndEmail: TGenerateCvAndEmailFn;
} => {
	const existingExtract = deps.extractJobPosting;
	const existingGenerate = deps.generateCvAndEmail;

	const isExtractMissing = !existingExtract;
	if (isExtractMissing) {
		const provider = createApplicationAiProvider();
		const extractJobPosting = makeExtractJobPosting(provider);
		const generateCvAndEmail =
			existingGenerate ?? makeGenerateCvAndEmail(provider);
		return { extractJobPosting, generateCvAndEmail };
	}

	const isGenerateMissing = !existingGenerate;
	if (isGenerateMissing) {
		const provider = createApplicationAiProvider();
		const generateCvAndEmail = makeGenerateCvAndEmail(provider);
		return {
			extractJobPosting: existingExtract,
			generateCvAndEmail,
		};
	}

	return {
		extractJobPosting: existingExtract,
		generateCvAndEmail: existingGenerate,
	};
};

const resolveCompileTexToPdf = (
	compileFn?: (texSource: string) => Promise<Buffer>,
): ((texSource: string) => Promise<Buffer>) => {
	const hasCompileFn = !!compileFn;
	if (hasCompileFn) {
		return compileFn;
	}
	const compiler = createTexCompiler();
	return compiler.compileTexToPdf;
};

export const applicationProcessJob = (
	applicationId: string,
	deps: TApplicationProcessJobDeps,
): Effect.Effect<void, AiError, TApplicationProcessServices> => {
	const resolvedAi = resolveAiTasks(deps);
	const resolvedCompileTexToPdf = resolveCompileTexToPdf(deps.compileTexToPdf);
	const resolvedDeps: TApplicationProcessDeps = {
		scraper: deps.scraper,
		extractJobPosting: resolvedAi.extractJobPosting,
		generateCvAndEmail: resolvedAi.generateCvAndEmail,
		compileTexToPdf: resolvedCompileTexToPdf,
		renderCvTex: deps.renderCvTex,
		logger: deps.logger,
		attempt: deps.attempt,
		maxAttempts: deps.maxAttempts,
	};
	return applicationProcessExecute(applicationId, resolvedDeps);
};
