import {
	CREDIT_COST,
	CREDIT_REFERENCE_TYPE,
	JOB_SEARCH_STATUS,
} from "@app/schemas";
import { Effect } from "effect";
import { creditRefund, type TCreditRepoId } from "#/credit/index.ts";
import {
	JobSearchRepo,
	type TJobSearchRepoId,
} from "#/job-search/domain/job-search.ts";
import { logger } from "#/platform/observability/logger.ts";

const STALE_TIMEOUT_MINUTES = 5;
const MILLISECONDS_PER_SECOND = 1000;
const SECONDS_PER_MINUTE = 60;
const STALE_TIMEOUT_MS =
	STALE_TIMEOUT_MINUTES * SECONDS_PER_MINUTE * MILLISECONDS_PER_SECOND;

export type TJobSearchFailExpiredServices = TJobSearchRepoId | TCreditRepoId;

export const jobSearchFailExpiredScheduler = (
	nowMs?: number,
): Effect.Effect<void, unknown, TJobSearchFailExpiredServices> => {
	const currentMs = nowMs ?? Date.now();
	const cutoffTime = currentMs - STALE_TIMEOUT_MS;
	const cutoff = new Date(cutoffTime);

	return Effect.gen(function* () {
		const jobSearchRepo = yield* JobSearchRepo;
		const staleSearches = yield* jobSearchRepo.findByStatusAndUpdatedBefore({
			status: JOB_SEARCH_STATUS.PROCESSING,
			cutoff,
		});

		for (const searchRecord of staleSearches) {
			const jobSearchId = searchRecord.id;
			const userId = searchRecord.userId;

			const markFailedEffect = jobSearchRepo.markFailed({
				id: jobSearchId,
				errorMessage: "Search timed out",
			});
			const handledMarkFailed = Effect.catch(markFailedEffect, (cause) => {
				const logMeta = { err: cause, jobSearchId, userId };
				logger.error(logMeta, "job_search.stale.mark_failed_error");
				return Effect.succeed(null);
			});
			yield* handledMarkFailed;

			const refundInput = {
				userId,
				amount: CREDIT_COST.SEARCH,
				referenceId: jobSearchId,
				referenceType: CREDIT_REFERENCE_TYPE.JOB_SEARCH,
			};
			const refundEffect = creditRefund(refundInput);
			const handledRefund = Effect.catch(refundEffect, (cause) => {
				const logMeta = { err: cause, jobSearchId, userId };
				logger.error(logMeta, "job_search.stale.refund_error");
				return Effect.succeed(null);
			});
			yield* handledRefund;

			const logMeta = { jobSearchId, userId };
			logger.error(logMeta, "job_search.stale.swept");
		}
	});
};
