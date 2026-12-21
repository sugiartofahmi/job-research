import {
	extractedJobSchema,
	makeExtractJobPosting,
	type TExtractedJob,
	type TExtractJobInput,
	type TExtractJobPostingFn,
	type TExtractJobResult,
} from "#/application/application/application-extract-job-posting.ts";
import {
	createApplicationAiProvider,
	generatedCvAndEmailSchema,
	makeGenerateCvAndEmail,
	type TGenerateCvAndEmailFn,
	type TGenerateCvAndEmailInput,
	type TGenerateCvAndEmailResult,
	type TGeneratedCvAndEmail,
} from "#/application/application/application-generate-cv-and-email.ts";
import type { TApplicationProcessPayload } from "#/application/application/application-queue-publish.ts";
import {
	ApplicationRepo,
	type TApplicationCompleteData,
	type TApplicationCreateData,
	type TApplicationCvRecord,
	type TApplicationCvUpsertData,
	type TApplicationDeleteNoteInput,
	type TApplicationListByStatusInput,
	type TApplicationNoteCreateData,
	type TApplicationNoteRecord,
	type TApplicationRecord,
	type TApplicationRepo,
	type TApplicationRepoId,
	type TApplicationUpdateCvPathsInput,
	type TApplicationUpdateCvStatusInput,
	type TApplicationUpdateStatusInput,
	type TApplicationUpdateStatusWithVersionInput,
} from "#/application/domain/application.ts";
import { applicationRepoLayer } from "#/application/infrastructure/application-repository.ts";
import {
	applicationProcessExecute,
	applicationProcessJob,
	createApplicationScraper,
	type TApplicationProcessDeps,
	type TApplicationProcessJobDeps,
	type TApplicationProcessLogger,
	type TApplicationProcessServices,
	type TRenderCvTexFn,
} from "#/application/jobs/application-process-job.ts";
import {
	applicationRouterBuild,
	type TApplicationRouter,
} from "#/application/presentation/application-router.ts";
import {
	applicationFailExpiredScheduler,
	type TApplicationFailExpiredServices,
} from "#/application/schedulers/application-fail-expired-scheduler.ts";

export {
	ApplicationRepo,
	applicationFailExpiredScheduler,
	applicationProcessExecute,
	applicationProcessJob,
	createApplicationAiProvider,
	createApplicationScraper,
	extractedJobSchema,
	generatedCvAndEmailSchema,
	makeExtractJobPosting,
	makeGenerateCvAndEmail,
};

export type {
	TApplicationCompleteData,
	TApplicationCreateData,
	TApplicationCvRecord,
	TApplicationCvUpsertData,
	TApplicationDeleteNoteInput,
	TApplicationFailExpiredServices,
	TApplicationListByStatusInput,
	TApplicationNoteCreateData,
	TApplicationNoteRecord,
	TApplicationProcessDeps,
	TApplicationProcessJobDeps,
	TApplicationProcessLogger,
	TApplicationProcessPayload,
	TApplicationProcessServices,
	TApplicationRecord,
	TApplicationRepo,
	TApplicationRepoId,
	TApplicationRouter,
	TApplicationUpdateCvPathsInput,
	TApplicationUpdateCvStatusInput,
	TApplicationUpdateStatusInput,
	TApplicationUpdateStatusWithVersionInput,
	TExtractedJob,
	TExtractJobInput,
	TExtractJobPostingFn,
	TExtractJobResult,
	TGenerateCvAndEmailFn,
	TGenerateCvAndEmailInput,
	TGenerateCvAndEmailResult,
	TGeneratedCvAndEmail,
	TRenderCvTexFn,
};

export const applicationModule: {
	layer: typeof applicationRepoLayer;
	routerBuild: typeof applicationRouterBuild;
} = {
	layer: applicationRepoLayer,
	routerBuild: applicationRouterBuild,
};
