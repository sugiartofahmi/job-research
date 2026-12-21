import {
	CREDIT_COST,
	CREDIT_REFERENCE_TYPE,
	CREDIT_TRANSACTION_CATEGORY,
	type TJobSearch,
	type TJobSearchCreateInput,
	type TJobSearchResultItem,
} from "@app/schemas";
import { createSerperClient, type TSerperSearchInput } from "@app/serper";
import { A } from "@mobily/ts-belt";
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
	type TJobSearchRepoId,
} from "#/job-search/domain/job-search.ts";
import { env } from "#/platform/config/env.ts";
import {
	EBadRequest,
	type EConflict,
	type EDatabase,
	type ENotFound,
} from "#/shared/errors.ts";

export const jobSearchCreate = Effect.fn("jobSearchCreate")(function* (
	userId: string,
	input: TJobSearchCreateInput,
): Effect.fn.Return<
	TJobSearch,
	EBadRequest | ENotFound | EConflict | EDatabase,
	TJobSearchRepoId | TCreditRepoId
> {
	const apiKey = env.SERPER_API_KEY;
	const isApiKeyMissing = !apiKey;
	if (isApiKeyMissing) {
		const configError = new EBadRequest({
			message: "Serper API key is not configured",
		});
		return yield* configError;
	}

	const jobSearchRepo = yield* JobSearchRepo;
	const jobSearchId = crypto.randomUUID();

	const deductInput = {
		userId,
		amount: CREDIT_COST.SEARCH,
		category: CREDIT_TRANSACTION_CATEGORY.SEARCH,
		referenceType: CREDIT_REFERENCE_TYPE.JOB_SEARCH,
		referenceId: jobSearchId,
	};
	yield* creditDeduct(deductInput);

	const serperClient = createSerperClient({ apiKey });
	const filters = input.filters ?? {};
	const searchInput: TSerperSearchInput = {
		query: input.query,
		location: input.location,
		sites: filters.sites,
		dateRange: filters.dateRange,
	};

	const serperEffect = Effect.tryPromise({
		try: () => serperClient.search(searchInput),
		catch: (cause) => {
			const isErrorInstance = cause instanceof Error;
			const errorMessage = isErrorInstance ? cause.message : String(cause);
			return new EBadRequest({
				message: `Job search failed: ${errorMessage}`,
			});
		},
	});

	const serperResult = yield* serperEffect.pipe(
		Effect.catch((serperError) =>
			Effect.gen(function* () {
				const refundInput = {
					userId,
					amount: CREDIT_COST.SEARCH,
					referenceType: CREDIT_REFERENCE_TYPE.JOB_SEARCH,
					referenceId: jobSearchId,
				};
				yield* creditRefund(refundInput);
				return yield* Effect.fail(serperError);
			}),
		),
	);

	const mappedResults: readonly TJobSearchResultItem[] = A.map(
		serperResult.items,
		(item) => ({
			position: item.position,
			title: item.title,
			url: item.url,
			domain: item.domain,
			snippet: item.snippet,
		}),
	);

	const insertInput: TJobSearchInsertInput = {
		id: jobSearchId,
		userId,
		query: input.query,
		location: input.location ?? null,
		filters,
		results: mappedResults,
		resultCount: mappedResults.length,
	};

	const savedRecord = yield* jobSearchRepo.insert(insertInput);
	return toJobSearchDto(savedRecord);
});
