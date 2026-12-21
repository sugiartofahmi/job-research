import { jobPublisherCreate } from "@app/queue";
import { CREDIT_REFERENCE_TYPE } from "@app/schemas";
import { Effect } from "effect";
import { APPLICATION_LOG_EVENT } from "#/application/domain/application.ts";
import { creditRefund, type TCreditRepoId } from "#/credit/index.ts";
import { logger } from "#/platform/observability/logger.ts";
import { QUEUE_NAME } from "#/platform/queue/queue-names.ts";
import {
	QueueService,
	type TQueueServiceId,
} from "#/platform/queue/rabbitmq.ts";
import { EQueue } from "#/shared/errors.ts";

export type TApplicationProcessPayload = {
	readonly applicationId: string;
};

export type TCompensateApplicationCreditInput = {
	readonly userId: string;
	readonly amount: number;
	readonly referenceId: string;
};

export type TPublishApplicationsInput = {
	readonly applicationIds: readonly string[];
	readonly userId: string;
	readonly creditAmount: number;
	readonly creditReferenceId: string;
};

export const compensateApplicationCredit = (
	input: TCompensateApplicationCreditInput,
): Effect.Effect<void, never, TCreditRepoId> => {
	const refundInput = {
		userId: input.userId,
		amount: input.amount,
		referenceType: CREDIT_REFERENCE_TYPE.APPLICATION,
		referenceId: input.referenceId,
	};
	const refundEffect = creditRefund(refundInput);
	return refundEffect.pipe(
		Effect.asVoid,
		Effect.catch((refundCause) => {
			const logMeta = {
				err: refundCause,
				userId: input.userId,
				amount: input.amount,
				referenceId: input.referenceId,
			};
			logger.error(logMeta, APPLICATION_LOG_EVENT.CREDIT_REFUND_FAILED);
			return Effect.void;
		}),
	);
};

export const publishApplicationsToQueue = (
	input: TPublishApplicationsInput,
): Effect.Effect<void, EQueue, TQueueServiceId | TCreditRepoId> => {
	const publishEffect = Effect.gen(function* () {
		const queueService = yield* QueueService;
		const channel = yield* queueService.channel();
		const publisher = yield* Effect.tryPromise({
			try: () =>
				jobPublisherCreate<TApplicationProcessPayload>(
					QUEUE_NAME.APPLICATION_PROCESS,
					channel,
				),
			catch: (cause) => new EQueue({ cause }),
		});

		for (const applicationId of input.applicationIds) {
			yield* Effect.tryPromise({
				try: () => publisher.add({ applicationId }),
				catch: (cause) => new EQueue({ cause }),
			});
		}
	});

	return publishEffect.pipe(
		Effect.catch((queueError) =>
			Effect.gen(function* () {
				const logMeta = {
					err: queueError,
					userId: input.userId,
					applicationIds: input.applicationIds,
				};
				logger.error(logMeta, APPLICATION_LOG_EVENT.QUEUE_PUBLISH_FAILED);
				yield* compensateApplicationCredit({
					userId: input.userId,
					amount: input.creditAmount,
					referenceId: input.creditReferenceId,
				});
				return yield* Effect.fail(queueError);
			}),
		),
	);
};
