import {
	cvTemplateSchema,
	cvTemplateListSchema,
	cvTemplateCreateInputSchema,
	cvTemplateUpdateInputSchema,
	cvTemplateIdInputSchema,
} from "@app/schemas";
import { oc } from "@orpc/contract";
import { z } from "zod";
import { HTTP_METHOD } from "./http-methods.ts";
import { ROUTE_PATH } from "./route-paths.ts";

export const cvTemplateContract = {
	list: oc
		.route({ method: HTTP_METHOD.GET, path: ROUTE_PATH.CV_TEMPLATES })
		.input(z.object({}))
		.output(cvTemplateListSchema),

	get: oc
		.route({ method: HTTP_METHOD.GET, path: ROUTE_PATH.CV_TEMPLATE })
		.input(cvTemplateIdInputSchema)
		.output(cvTemplateSchema),

	create: oc
		.route({ method: HTTP_METHOD.POST, path: ROUTE_PATH.CV_TEMPLATES })
		.input(cvTemplateCreateInputSchema)
		.output(cvTemplateSchema),

	update: oc
		.route({ method: HTTP_METHOD.PATCH, path: ROUTE_PATH.CV_TEMPLATE })
		.input(cvTemplateUpdateInputSchema)
		.output(cvTemplateSchema),

	remove: oc
		.route({ method: HTTP_METHOD.DELETE, path: ROUTE_PATH.CV_TEMPLATE })
		.input(cvTemplateIdInputSchema)
		.output(cvTemplateIdInputSchema),
};
