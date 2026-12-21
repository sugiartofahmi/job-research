import { CREDIT_COST, CREDIT_REFERENCE_TYPE } from "@app/schemas";
import { Effect } from "effect";
import {
	ApplicationRepo,
	type TApplicationRepoId,
} from "#/application/domain/application.ts";
import { creditRefund, type TCreditRepoId } from "#/credit/index.ts";
import { logger } from "#/platform/observability/logger.ts";

const STALE_TIMEOUT_MINUTES = 5;
const MILLISECONDS_PER_SECOND = 1000;
const SECONDS_PER_MINUTE = 60;
const STALE_TIMEOUT_MS =
	STALE_TIMEOUT_MINUTES * SECONDS_PER_MINUTE * MILLISECONDS_PER_SECOND;

export type TApplicationFailExpiredServices =
	| TApplicationRepoId
	| TCreditRepoId;

export const applicationFailExpiredScheduler = (
	nowMs?: number,
): Effect.Effect<void, unknown, TApplicationFailExpiredServices> => {
	const currentMs = nowMs ?? Date.now();
	const cutoffTime = currentMs - STALE_TIMEOUT_MS;
	const cutoff = new Date(cutoffTime);

	return Effect.gen(function* () {
		const applicationRepo = yield* ApplicationRepo;
		const staleApplications =
			yield* applicationRepo.findStaleProcessing(cutoff);

		for (const application of staleApplications) {
			const applicationId = application.id;
			const userId = application.userId;

			const markFailedEffect = applicationRepo.markFailed(
				applicationId,
				"Processing timed out",
			);
			const handledMarkFailed = Effect.catch(markFailedEffect, (cause) => {
				const logMeta = { err: cause, applicationId, userId };
				logger.error(logMeta, "application.stale.mark_failed_error");
				return Effect.succeed(null);
			});
			yield* handledMarkFailed;

			const refundInput = {
				userId,
				amount: CREDIT_COST.APPLICATION_PROCESS,
				referenceId: applicationId,
				referenceType: CREDIT_REFERENCE_TYPE.APPLICATION,
			};
			const refundEffect = creditRefund(refundInput);
			const handledRefund = Effect.catch(refundEffect, (cause) => {
				const logMeta = { err: cause, applicationId, userId };
				logger.error(logMeta, "application.stale.refund_error");
				return Effect.succeed(null);
			});
			yield* handledRefund;

			const logMeta = { applicationId, userId };
			logger.error(logMeta, "application.stale.swept");
		}
	});
};
