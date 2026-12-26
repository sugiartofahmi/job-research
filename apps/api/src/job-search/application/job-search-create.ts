import { jobPublisherCreate } from "@app/queue";
import {
	CREDIT_COST,
	CREDIT_REFERENCE_TYPE,
	CREDIT_TRANSACTION_CATEGORY,
	JOB_SEARCH_STATUS,
	type TJobSearch,
	type TJobSearchCreateInput,
} from "@app/schemas";
import { Effect } from "effect";
import {
	creditDeduct,
	creditRefund,
	type TCreditRepoId,
} from "#/credit/index.ts";
import { toJobSearchDto } from "#/job-search/application/to-job-search-dto.ts";
import {
	JobSearchRepo,
	type TJobSearchInsertInput,
	type TJobSearchRepo,
	type TJobSearchRepoId,
} from "#/job-search/domain/job-search.ts";
import { logger } from "#/platform/observability/logger.ts";
import { QUEUE_NAME } from "#/platform/queue/queue-names.ts";
import {
	QueueService,
	type TQueueServiceId,
} from "#/platform/queue/rabbitmq.ts";
import {
	type EBadRequest,
	type EConflict,
	type EDatabase,
	EInternal,
	type ENotFound,
} from "#/shared/errors.ts";

export type TJobSearchQueuePayload = {
	readonly jobSearchId: string;
};

const toErrorMessage = (cause: unknown): string => {
	const isErrorInstance = cause instanceof Error;
	if (isErrorInstance) {
		return cause.message;
	}
	return String(cause);
};

const compensateCredit = (
	userId: string,
	jobSearchId: string,
): Effect.Effect<void, never, TCreditRepoId> => {
	const refundInput = {
		userId,
		amount: CREDIT_COST.SEARCH,
		referenceType: CREDIT_REFERENCE_TYPE.JOB_SEARCH,
		referenceId: jobSearchId,
	};
	const refundEffect = creditRefund(refundInput);
	const handledRefund = Effect.catch(refundEffect, (refundCause) => {
		const logMeta = {
			err: refundCause,
			userId,
			jobSearchId,
		};
		logger.error(logMeta, "job_search.create.credit_refund_failed");
		return Effect.succeed(null);
	});
	return Effect.asVoid(handledRefund);
};

const markSearchFailed = (
	jobSearchRepo: TJobSearchRepo,
	jobSearchId: string,
	errorMessage: string,
): Effect.Effect<void, never> => {
	const markFailedEffect = jobSearchRepo.markFailed({
		id: jobSearchId,
		errorMessage,
	});
	const handledMarkFailed = Effect.catch(markFailedEffect, (markCause) => {
		const logMeta = {
			err: markCause,
			jobSearchId,
		};
		logger.error(logMeta, "job_search.create.mark_failed_error");
		return Effect.succeed(null);
	});
	return Effect.asVoid(handledMarkFailed);
};

export const jobSearchCreate = Effect.fn("jobSearchCreate")(function* (
	userId: string,
	input: TJobSearchCreateInput,
): Effect.fn.Return<
	TJobSearch,
	EBadRequest | ENotFound | EConflict | EDatabase | EInternal,
	TJobSearchRepoId | TCreditRepoId | TQueueServiceId
> {
	const jobSearchRepo = yield* JobSearchRepo;
	const jobSearchId = crypto.randomUUID();

	const rawFilters = input.filters ?? {};
	const country = rawFilters.country ?? "id";
	const language = rawFilters.language ?? "en";
	const filters = {
		...rawFilters,
		country,
		language,
	};

	const deductInput = {
		userId,
		amount: CREDIT_COST.SEARCH,
		category: CREDIT_TRANSACTION_CATEGORY.SEARCH,
		referenceType: CREDIT_REFERENCE_TYPE.JOB_SEARCH,
		referenceId: jobSearchId,
	};
	yield* creditDeduct(deductInput);

	const insertInput: TJobSearchInsertInput = {
		id: jobSearchId,
		userId,
		query: input.query,
		location: input.location ?? null,
		filters,
		results: [],
		resultCount: 0,
		status: JOB_SEARCH_STATUS.QUEUED,
		errorMessage: null,
	};

	const insertEffect = jobSearchRepo.insert(insertInput);
	const handledInsert = Effect.catch(insertEffect, (databaseError) =>
		Effect.gen(function* () {
			yield* compensateCredit(userId, jobSearchId);
			return yield* Effect.fail(databaseError);
		}),
	);
	const savedRecord = yield* handledInsert;

	const publishEffect = Effect.gen(function* () {
		const queueService = yield* QueueService;
		const channel = yield* queueService.channel();
		const publisher = yield* Effect.tryPromise({
			try: () =>
				jobPublisherCreate<TJobSearchQueuePayload>(
					QUEUE_NAME.JOB_SEARCH_PROCESS,
					channel,
				),
			catch: (cause) => cause,
		});
		yield* Effect.tryPromise({
			try: () => publisher.add({ jobSearchId }),
			catch: (cause) => cause,
		});
	});

	const handledPublish = Effect.catch(publishEffect, (cause) =>
		Effect.gen(function* () {
			const logMeta = {
				err: cause,
				userId,
				jobSearchId,
			};
			logger.error(logMeta, "job_search.create.queue_publish_failed");
			const errorMessage = toErrorMessage(cause);
			yield* markSearchFailed(jobSearchRepo, jobSearchId, errorMessage);
			yield* compensateCredit(userId, jobSearchId);
			const internalError = new EInternal({ cause });
			return yield* Effect.fail(internalError);
		}),
	);
	yield* handledPublish;

	return toJobSearchDto(savedRecord);
});
