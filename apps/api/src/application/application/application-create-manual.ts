import {
	APPLICATION_SOURCE,
	APPLICATION_STATUS,
	CREDIT_COST,
	CREDIT_REFERENCE_TYPE,
	CREDIT_TRANSACTION_CATEGORY,
	type TApplication,
	type TApplicationCreateManualInput,
} from "@app/schemas";
import { Effect } from "effect";
import {
	compensateApplicationCredit,
	publishApplicationsToQueue,
} from "#/application/application/application-queue-publish.ts";
import { toApplicationDto } from "#/application/application/to-application-dto.ts";
import {
	ApplicationRepo,
	type TApplicationCreateData,
	type TApplicationRepoId,
} from "#/application/domain/application.ts";
import { creditDeduct, type TCreditRepoId } from "#/credit/index.ts";
import type { TQueueServiceId } from "#/platform/queue/rabbitmq.ts";
import type {
	EBadRequest,
	EConflict,
	EDatabase,
	ENotFound,
	EQueue,
} from "#/shared/errors.ts";

export const applicationCreateManual = Effect.fn("applicationCreateManual")(
	function* (
		userId: string,
		input: TApplicationCreateManualInput,
	): Effect.fn.Return<
		TApplication,
		EBadRequest | ENotFound | EConflict | EDatabase | EQueue,
		TApplicationRepoId | TCreditRepoId | TQueueServiceId
	> {
		const operationId = crypto.randomUUID();
		const deductInput = {
			userId,
			amount: CREDIT_COST.APPLICATION_PROCESS,
			category: CREDIT_TRANSACTION_CATEGORY.APPLICATION_PROCESS,
			referenceType: CREDIT_REFERENCE_TYPE.APPLICATION,
			referenceId: operationId,
		};
		yield* creditDeduct(deductInput);

		const applicationRepo = yield* ApplicationRepo;
		const createData: TApplicationCreateData = {
			userId,
			jobSearchId: null,
			source: APPLICATION_SOURCE.MANUAL,
			jobUrl: input.jobUrl,
			jobTitle: "",
			companyName: "",
			location: "",
			status: APPLICATION_STATUS.QUEUED,
		};

		const createEffect = applicationRepo.create(createData);
		const createdRecord = yield* createEffect.pipe(
			Effect.catch((databaseError) =>
				Effect.gen(function* () {
					yield* compensateApplicationCredit({
						userId,
						amount: CREDIT_COST.APPLICATION_PROCESS,
						referenceId: operationId,
					});
					return yield* Effect.fail(databaseError);
				}),
			),
		);

		yield* publishApplicationsToQueue({
			applicationIds: [createdRecord.id],
			userId,
			creditAmount: CREDIT_COST.APPLICATION_PROCESS,
			creditReferenceId: operationId,
		});

		return toApplicationDto(createdRecord);
	},
);
