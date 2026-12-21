import type { ContractRouterClient } from "@orpc/contract";
import { activityContract } from "./activity.ts";
import { applicationContract } from "./application.ts";
import { creditContract } from "./credit.ts";
import { cvTemplateContract } from "./cv-template.ts";
import { healthContract } from "./health.ts";
import { meContract } from "./me.ts";
import { permissionContract } from "./permission.ts";
import { profileContract } from "./profile.ts";
import { roleContract } from "./role.ts";
import { jobSearchContract } from "./job-search.ts";
import { userContract } from "./user.ts";

export { API_BASE_PATH, apiPathOf } from "./api-paths.ts";
export { HTTP_METHOD, type THttpMethod } from "./http-methods.ts";
export {
	contractProceduresOf,
	type TContractProcedureEntry,
} from "./procedures.ts";
export { ROUTE_PATH, type TRoutePath } from "./route-paths.ts";
export { WEB_BASE_PATH, webPathOf } from "./web-paths.ts";

export const appContract = {
	health: healthContract,
	me: meContract,
	user: userContract,
	role: roleContract,
	permission: permissionContract,
	activity: activityContract,
	credit: creditContract,
	cvTemplate: cvTemplateContract,
	profile: profileContract,
	jobSearch: jobSearchContract,
	application: applicationContract,
};

export type TAppContract = typeof appContract;

export type TAppRouterClient = ContractRouterClient<TAppContract>;
