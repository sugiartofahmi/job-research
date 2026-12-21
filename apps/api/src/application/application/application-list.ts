import type { TApplicationList, TApplicationListInput } from "@app/schemas";
import { A } from "@mobily/ts-belt";
import { Effect } from "effect";
import { toApplicationDto } from "#/application/application/to-application-dto.ts";
import {
	ApplicationRepo,
	type TApplicationRecord,
	type TApplicationRepo,
	type TApplicationRepoId,
} from "#/application/domain/application.ts";
import type { EDatabase } from "#/shared/errors.ts";
import type { TRowPage } from "#/shared/pagination.ts";

type TFetchApplicationsPageInput = {
	readonly applicationRepo: TApplicationRepo;
	readonly userId: string;
	readonly listInput: TApplicationListInput;
};

const fetchApplicationsPage = (
	params: TFetchApplicationsPageInput,
): Effect.Effect<TRowPage<TApplicationRecord>, EDatabase> => {
	const statusFilter = params.listInput.status;
	const hasStatusFilter = !!statusFilter;
	if (hasStatusFilter) {
		return params.applicationRepo.listByUserAndStatus({
			userId: params.userId,
			status: statusFilter,
			pagination: params.listInput,
		});
	}
	return params.applicationRepo.listByUser(params.userId, params.listInput);
};

export const applicationList = Effect.fn("applicationList")(function* (
	userId: string,
	input: TApplicationListInput,
): Effect.fn.Return<TApplicationList, EDatabase, TApplicationRepoId> {
	const applicationRepo = yield* ApplicationRepo;
	const pageResult = yield* fetchApplicationsPage({
		applicationRepo,
		userId,
		listInput: input,
	});
	const mappedItems = A.map(pageResult.items, toApplicationDto);
	return {
		items: mappedItems,
		total: pageResult.total,
		page: input.page,
		pageSize: input.pageSize,
	};
});
