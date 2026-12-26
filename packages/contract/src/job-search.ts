import {
	jobSearchCreateInputSchema,
	jobSearchIdInputSchema,
	jobSearchListInputSchema,
	jobSearchListSchema,
	jobSearchOptionsSchema,
	jobSearchSchema,
} from "@app/schemas";
import { oc } from "@orpc/contract";
import { HTTP_METHOD } from "./http-methods.ts";
import { ROUTE_PATH } from "./route-paths.ts";

export const jobSearchContract = {
	list: oc
		.route({ method: HTTP_METHOD.GET, path: ROUTE_PATH.JOB_SEARCHES })
		.input(jobSearchListInputSchema)
		.output(jobSearchListSchema),

	options: oc
		.route({ method: HTTP_METHOD.GET, path: ROUTE_PATH.JOB_SEARCH_OPTIONS })
		.output(jobSearchOptionsSchema),

	get: oc
		.route({ method: HTTP_METHOD.GET, path: ROUTE_PATH.JOB_SEARCH })
		.input(jobSearchIdInputSchema)
		.output(jobSearchSchema),

	create: oc
		.route({ method: HTTP_METHOD.POST, path: ROUTE_PATH.JOB_SEARCHES })
		.input(jobSearchCreateInputSchema)
		.output(jobSearchSchema),
};
