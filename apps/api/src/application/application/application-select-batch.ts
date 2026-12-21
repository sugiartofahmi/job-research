import {
	APPLICATION_SOURCE,
	APPLICATION_STATUS,
	CREDIT_COST,
	CREDIT_REFERENCE_TYPE,
	CREDIT_TRANSACTION_CATEGORY,
	type TApplicationBatchCreateOutput,
	type TApplicationSelectBatchInput,
} from "@app/schemas";
import { A } from "@mobily/ts-belt";
import { Effect } from "effect";
import {
	compensateApplicationCredit,
	publishApplicationsToQueue,
} from "#/application/application/application-queue-publish.ts";
import { toApplicationDto } from "#/application/application/to-application-dto.ts";
import {
	APPLICATION_ERROR_MESSAGE,
	ApplicationRepo,
	type TApplicationCreateData,
	type TApplicationRepo,
	type TApplicationRepoId,
} from "#/application/domain/application.ts";
import { creditDeduct, type TCreditRepoId } from "#/credit/index.ts";
import { JobSearchRepo, type TJobSearchRepoId } from "#/job-search/index.ts";
import type { TQueueServiceId } from "#/platform/queue/rabbitmq.ts";
import {
	type EBadRequest,
	type EConflict,
	type EDatabase,
	ENotFound,
	type EQueue,
} from "#/shared/errors.ts";

const EXISTING_URLS_PAGE_SIZE = 100;

const collectExistingJobUrls = (
	applicationRepo: TApplicationRepo,
	userId: string,
): Effect.Effect<Set<string>, EDatabase> =>
	Effect.gen(function* () {
		const existingUrls = new Set<string>();
		let page = 1;
		let hasMorePages = true;

		while (hasMorePages) {
			const pageResult = yield* applicationRepo.listByUser(userId, {
				page,
				pageSize: EXISTING_URLS_PAGE_SIZE,
			});
			for (const existingRecord of pageResult.items) {
				existingUrls.add(existingRecord.jobUrl);
			}
			const fetchedCount = page * EXISTING_URLS_PAGE_SIZE;
			const isEmptyPage = pageResult.items.length === 0;
			const isAllFetched = fetchedCount >= pageResult.total;
			const isFinished = isEmptyPage || isAllFetched;
			hasMorePages = !isFinished;
			page += 1;
		}

		return existingUrls;
	});

export const applicationSelectBatch = Effect.fn("applicationSelectBatch")(
	function* (
		userId: string,
		input: TApplicationSelectBatchInput,
	): Effect.fn.Return<
		TApplicationBatchCreateOutput,
		EBadRequest | ENotFound | EConflict | EDatabase | EQueue,
		TApplicationRepoId | TJobSearchRepoId | TCreditRepoId | TQueueServiceId
	> {
		const jobSearchRepo = yield* JobSearchRepo;
		const jobSearchRecord = yield* jobSearchRepo.findByIdForUser(
			input.jobSearchId,
			userId,
		);
		const isJobSearchMissing = !jobSearchRecord;
		if (isJobSearchMissing) {
			const notFoundError = new ENotFound({
				message: APPLICATION_ERROR_MESSAGE.JOB_SEARCH_NOT_FOUND,
			});
			return yield* notFoundError;
		}

		const applicationRepo = yield* ApplicationRepo;
		const existingUrls = yield* collectExistingJobUrls(applicationRepo, userId);

		const urlSet = new Set(input.jobUrls);
		const uniqueInputUrls = Array.from(urlSet);
		const newJobUrls = A.filter(
			uniqueInputUrls,
			(jobUrl) => !existingUrls.has(jobUrl),
		);

		const hasNoNewUrls = newJobUrls.length === 0;
		if (hasNoNewUrls) {
			return { applications: [] };
		}

		const totalCreditCost = newJobUrls.length * CREDIT_COST.APPLICATION_PROCESS;
		const batchReferenceId = crypto.randomUUID();
		const deductInput = {
			userId,
			amount: totalCreditCost,
			category: CREDIT_TRANSACTION_CATEGORY.APPLICATION_PROCESS,
			referenceType: CREDIT_REFERENCE_TYPE.APPLICATION,
			referenceId: batchReferenceId,
		};
		yield* creditDeduct(deductInput);

		const searchLocation = jobSearchRecord.location ?? "";
		const itemsToCreate: readonly TApplicationCreateData[] = A.map(
			newJobUrls,
			(jobUrl) => {
				const matchedResult = jobSearchRecord.results.find(
					(resultItem) => resultItem.url === jobUrl,
				);
				const resolvedTitle = matchedResult ? matchedResult.title : "";
				return {
					userId,
					jobSearchId: jobSearchRecord.id,
					source: APPLICATION_SOURCE.SEARCH,
					jobUrl,
					jobTitle: resolvedTitle,
					companyName: "",
					location: searchLocation,
					status: APPLICATION_STATUS.QUEUED,
				};
			},
		);

		const createEffect = applicationRepo.createMany(itemsToCreate);
		const createdRecords = yield* createEffect.pipe(
			Effect.catch((databaseError) =>
				Effect.gen(function* () {
					yield* compensateApplicationCredit({
						userId,
						amount: totalCreditCost,
						referenceId: batchReferenceId,
					});
					return yield* Effect.fail(databaseError);
				}),
			),
		);

		const createdIds = A.map(createdRecords, (record) => record.id);
		yield* publishApplicationsToQueue({
			applicationIds: createdIds,
			userId,
			creditAmount: totalCreditCost,
			creditReferenceId: batchReferenceId,
		});

		const mappedApplications = A.map(createdRecords, toApplicationDto);
		return { applications: [...mappedApplications] };
	},
);
