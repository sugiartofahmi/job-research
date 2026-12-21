import { cvTemplateCreate } from "#/cv-template/application/cv-template-create.ts";
import { cvTemplateDelete } from "#/cv-template/application/cv-template-delete.ts";
import { cvTemplateGet } from "#/cv-template/application/cv-template-get.ts";
import { cvTemplateList } from "#/cv-template/application/cv-template-list.ts";
import { cvTemplateEnsureDefault } from "#/cv-template/application/cv-template-seed.ts";
import { cvTemplateUpdate } from "#/cv-template/application/cv-template-update.ts";
import {
	CvTemplateRepo,
	type TCvTemplateRepo,
	type TCvTemplateRepoCreateInput,
	type TCvTemplateRepoId,
	type TCvTemplateRepoUpdateInput,
	type TCvTemplateRow,
} from "#/cv-template/domain/cv-template.ts";
import { cvTemplateRepoLayer } from "#/cv-template/infrastructure/cv-template-repository.ts";
import {
	cvTemplateRouterBuild,
	type TCvTemplateRouter,
} from "#/cv-template/presentation/cv-template-router.ts";

export {
	CvTemplateRepo,
	cvTemplateCreate,
	cvTemplateDelete,
	cvTemplateEnsureDefault,
	cvTemplateGet,
	cvTemplateList,
	cvTemplateUpdate,
};

export type {
	TCvTemplateRepo,
	TCvTemplateRepoCreateInput,
	TCvTemplateRepoId,
	TCvTemplateRepoUpdateInput,
	TCvTemplateRouter,
	TCvTemplateRow,
};

export const cvTemplateModule: {
	layer: typeof cvTemplateRepoLayer;
	routerBuild: typeof cvTemplateRouterBuild;
} = {
	layer: cvTemplateRepoLayer,
	routerBuild: cvTemplateRouterBuild,
};
