import type { TJobHandler } from "@app/queue";
import { logger } from "#/platform/observability/logger.ts";

export type TExampleJobPayload = {
	jobId: string;
};

export const exampleJobProcess: TJobHandler<TExampleJobPayload> = async (
	payload,
): Promise<void> => {
	logger.info({ jobId: payload.jobId }, "processing job");
};
