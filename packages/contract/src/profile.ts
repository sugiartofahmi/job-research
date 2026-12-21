import {
	userProfileSchema,
	profileUpdateInputSchema,
	profileParseCvInputSchema,
	cvContentSchema,
	cvTemplateSchema,
} from "@app/schemas";
import { oc } from "@orpc/contract";
import { z } from "zod";
import { HTTP_METHOD } from "./http-methods.ts";
import { ROUTE_PATH } from "./route-paths.ts";

export const profileContract = {
	get: oc
		.route({ method: HTTP_METHOD.GET, path: ROUTE_PATH.PROFILE })
		.input(z.object({}))
		.output(userProfileSchema),

	update: oc
		.route({ method: HTTP_METHOD.PATCH, path: ROUTE_PATH.PROFILE })
		.input(profileUpdateInputSchema)
		.output(userProfileSchema),

	parseCv: oc
		.route({ method: HTTP_METHOD.POST, path: ROUTE_PATH.PROFILE_PARSE_CV })
		.input(profileParseCvInputSchema)
		.output(cvContentSchema),

	previewCv: oc
		.route({ method: HTTP_METHOD.POST, path: ROUTE_PATH.PROFILE })
		.input(z.object({ cvTemplateId: z.uuid() }))
		.output(cvTemplateSchema),
};
