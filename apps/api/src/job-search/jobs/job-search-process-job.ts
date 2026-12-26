import {
	CREDIT_COST,
	CREDIT_REFERENCE_TYPE,
	type TJobSearchResultItem,
} from "@app/schemas";
import { createSerperClient, type TSerperSearchInput } from "@app/serper";
import { A } from "@mobily/ts-belt";
import { Effect } from "effect";
import { creditRefund, type TCreditRepoId } from "#/credit/index.ts";
import {
	JobSearchRepo,
	type TJobSearchRepoId,
} from "#/job-search/domain/job-search.ts";
import { env } from "#/platform/config/env.ts";
import { logger } from "#/platform/observability/logger.ts";

export type TJobSearchProcessPayload = {
	readonly jobSearchId: string;
};

export type TJobSearchProcessServices = TJobSearchRepoId | TCreditRepoId;

export const DEFAULT_JOB_SITES: readonly string[] = [
	"linkedin.com/jobs",
	"linkedin.com/posts",
	"jobstreet.co.id",
	"glints.com",
	"kalibrr.com",
	"techinasia.com/jobs",
];

export const EXCLUDED_URL_FRAGMENTS: readonly string[] = [
	"linkedin.com/in/",
	"linkedin.com/pulse/",
	"linkedin.com/company/",
];

const buildSearchQuery = (rawQuery: string): string => rawQuery.trim();

const isExcludedUrl = (url: string): boolean => {
	const normalizedUrl = url.toLowerCase();
	const isMatched = A.some(EXCLUDED_URL_FRAGMENTS, (fragment) =>
		normalizedUrl.includes(fragment),
	);
	return isMatched;
};

type TFailAndRefundInput = {
	readonly jobSearchId: string;
	readonly userId: string;
	readonly failureMessage: string;
};

const failAndRefund = (
	input: TFailAndRefundInput,
): Effect.Effect<void, never, TJobSearchRepoId | TCreditRepoId> =>
	Effect.gen(function* () {
		const jobSearchRepo = yield* JobSearchRepo;

		const markFailedEffect = jobSearchRepo.markFailed({
			id: input.jobSearchId,
			errorMessage: input.failureMessage,
		});
		const handledMarkFailed = Effect.catch(
			markFailedEffect,
			(markFailedError) => {
				const logMeta = {
					err: markFailedError,
					jobSearchId: input.jobSearchId,
				};
				logger.error(logMeta, "job_search.mark_failed.error");
				return Effect.succeed(null);
			},
		);
		yield* handledMarkFailed;

		const refundInput = {
			userId: input.userId,
			amount: CREDIT_COST.SEARCH,
			referenceType: CREDIT_REFERENCE_TYPE.JOB_SEARCH,
			referenceId: input.jobSearchId,
		};
		const refundEffect = creditRefund(refundInput);
		const handledRefund = Effect.catch(refundEffect, (refundError) => {
			const logMeta = {
				err: refundError,
				jobSearchId: input.jobSearchId,
				userId: input.userId,
			};
			logger.error(logMeta, "job_search.credit_refund.error");
			return Effect.succeed(null);
		});
		yield* handledRefund;
	});

export const jobSearchProcessJob = (
	jobSearchId: string,
): Effect.Effect<void, never, TJobSearchProcessServices> =>
	Effect.gen(function* () {
		const jobSearchRepo = yield* JobSearchRepo;

		const claimEffect = jobSearchRepo.markProcessing(jobSearchId);
		const mappedClaim = Effect.map(claimEffect, (claimed) => ({
			ok: true as const,
			claimed,
		}));
		const handledClaim = Effect.catch(mappedClaim, (cause) => {
			const logMeta = { err: cause, jobSearchId };
			logger.error(logMeta, "job_search.claim.failed");
			return Effect.succeed({ ok: false as const, claimed: null });
		});
		const claimResult = yield* handledClaim;

		const isClaimFailed = !claimResult.ok;
		if (isClaimFailed) {
			return;
		}

		const claimed = claimResult.claimed;
		const isClaimMissing = !claimed;
		if (isClaimMissing) {
			logger.info({ jobSearchId }, "job_search.process.skipped_unclaimed");
			return;
		}

		const userId = claimed.userId;

		const processEffect = Effect.gen(function* () {
			const apiKey = env.SERPER_API_KEY;
			const isApiKeyMissing = !apiKey;
			if (isApiKeyMissing) {
				const missingKeyError = new Error("Serper API key is not configured");
				return yield* Effect.fail(missingKeyError);
			}

			const serperClient = createSerperClient({ apiKey });
			const rawFilters = claimed.filters;
			const country = rawFilters.country ?? "id";
			const language = rawFilters.language ?? "en";
			const rawSites = rawFilters.sites ?? [];
			const trimmedSites = A.map(rawSites, (site) => site.trim());
			const customSites = A.filter(trimmedSites, (site) => site.length > 0);
			const hasCustomSites = customSites.length > 0;
			const targetSites = hasCustomSites ? customSites : DEFAULT_JOB_SITES;
			const searchQuery = buildSearchQuery(claimed.query);
			const searchInput: TSerperSearchInput = {
				query: searchQuery,
				location: claimed.location ?? undefined,
				sites: targetSites,
				dateRange: rawFilters.dateRange,
				gl: country,
				hl: language,
			};

			const serperResult = yield* Effect.tryPromise({
				try: () => serperClient.search(searchInput),
				catch: (cause) => cause,
			});

			const filteredItems = A.filter(serperResult.items, (item) => {
				const isExcluded = isExcludedUrl(item.url);
				return !isExcluded;
			});

			const mappedResults: readonly TJobSearchResultItem[] = A.mapWithIndex(
				filteredItems,
				(itemIndex, item) => ({
					position: itemIndex + 1,
					title: item.title,
					url: item.url,
					domain: item.domain,
					snippet: item.snippet,
				}),
			);

			yield* jobSearchRepo.markCompleted({
				id: jobSearchId,
				results: mappedResults,
				resultCount: mappedResults.length,
			});
		});

		const recoverFromFailure = (
			cause: unknown,
		): Effect.Effect<void, never, TJobSearchRepoId | TCreditRepoId> => {
			const logMeta = { err: cause, jobSearchId };
			logger.error(logMeta, "job_search.process.failed");
			const failureMessage =
				"Search failed due to a temporary service issue. Your credit has been refunded.";
			return failAndRefund({
				jobSearchId,
				userId,
				failureMessage,
			});
		};

		const caughtError = Effect.catch(processEffect, recoverFromFailure);
		const caughtDefect = Effect.catchDefect(caughtError, recoverFromFailure);
		yield* caughtDefect;
	});
