import {
	JobSearchRepo,
	type TJobSearchRecord,
	type TJobSearchRepoId,
} from "#/job-search/domain/job-search.ts";
import { jobSearchRepoLayer } from "#/job-search/infrastructure/job-search-repository.ts";
import {
	jobSearchRouterBuild,
	type TJobSearchRouter,
} from "#/job-search/presentation/job-search-router.ts";

export { JobSearchRepo };
export type { TJobSearchRecord, TJobSearchRepoId, TJobSearchRouter };

export const jobSearchModule: {
	layer: typeof jobSearchRepoLayer;
	routerBuild: typeof jobSearchRouterBuild;
} = {
	layer: jobSearchRepoLayer,
	routerBuild: jobSearchRouterBuild,
};
