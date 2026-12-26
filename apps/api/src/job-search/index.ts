import {
	JobSearchRepo,
	type TJobSearchFindByStatusAndUpdatedBeforeInput,
	type TJobSearchInsertInput,
	type TJobSearchMarkCompletedInput,
	type TJobSearchMarkFailedInput,
	type TJobSearchRecord,
	type TJobSearchRepo,
	type TJobSearchRepoId,
} from "#/job-search/domain/job-search.ts";
import { jobSearchRepoLayer } from "#/job-search/infrastructure/job-search-repository.ts";
import {
	jobSearchProcessJob,
	type TJobSearchProcessPayload,
	type TJobSearchProcessServices,
} from "#/job-search/jobs/job-search-process-job.ts";
import {
	jobSearchRouterBuild,
	type TJobSearchRouter,
} from "#/job-search/presentation/job-search-router.ts";
import {
	jobSearchFailExpiredScheduler,
	type TJobSearchFailExpiredServices,
} from "#/job-search/schedulers/job-search-fail-expired-scheduler.ts";

export { JobSearchRepo, jobSearchFailExpiredScheduler, jobSearchProcessJob };

export type {
	TJobSearchFailExpiredServices,
	TJobSearchFindByStatusAndUpdatedBeforeInput,
	TJobSearchInsertInput,
	TJobSearchMarkCompletedInput,
	TJobSearchMarkFailedInput,
	TJobSearchProcessPayload,
	TJobSearchProcessServices,
	TJobSearchRecord,
	TJobSearchRepo,
	TJobSearchRepoId,
	TJobSearchRouter,
};

export const jobSearchModule: {
	layer: typeof jobSearchRepoLayer;
	routerBuild: typeof jobSearchRouterBuild;
} = {
	layer: jobSearchRepoLayer,
	routerBuild: jobSearchRouterBuild,
};
