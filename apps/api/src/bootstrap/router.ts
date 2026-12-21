import { activityModule } from "#/activity/index.ts";
import { applicationModule } from "#/application/index.ts";
import { authModule } from "#/auth/index.ts";
import { creditModule } from "#/credit/index.ts";
import { cvTemplateModule } from "#/cv-template/index.ts";
import { healthModule } from "#/health/index.ts";
import { jobSearchModule } from "#/job-search/index.ts";
import { permissionModule } from "#/permission/index.ts";
import { profileModule } from "#/profile/index.ts";
import { roleModule } from "#/role/index.ts";
import { userModule } from "#/user/index.ts";
import { implementer } from "#/platform/orpc/implementer.ts";

const appRouter = implementer.router({
	health: healthModule.routerBuild(),
	me: authModule.routerBuild(),
	user: userModule.routerBuild(),
	role: roleModule.routerBuild(),
	permission: permissionModule.routerBuild(),
	activity: activityModule.routerBuild(),
	credit: creditModule.routerBuild(),
	cvTemplate: cvTemplateModule.routerBuild(),
	profile: profileModule.routerBuild(),
	jobSearch: jobSearchModule.routerBuild(),
	application: applicationModule.routerBuild(),
});

export type TAppRouter = typeof appRouter;

export const routerBuild = (): TAppRouter => appRouter;
