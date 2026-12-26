import "#/bootstrap/polyfill.ts";

import { createTexCompiler } from "@app/cv-renderer";
import { connectionUrlRedact } from "@app/logger";
import {
	attemptOf,
	JOB_RETRY_DEFAULT,
	jobWorkerCreate,
	type TJobHandler,
} from "@app/queue";
import { Effect } from "effect";
import { match } from "ts-pattern";
import { activityModule } from "#/activity/index.ts";
import {
	applicationFailExpiredScheduler,
	applicationProcessJob,
	createApplicationAiProvider,
	createApplicationScraper,
	makeExtractJobPosting,
	makeGenerateCvAndEmail,
	type TApplicationProcessPayload,
} from "#/application/index.ts";
import { runtime } from "#/bootstrap/compose.ts";
import {
	jobSearchFailExpiredScheduler,
	jobSearchProcessJob,
	type TJobSearchProcessPayload,
} from "#/job-search/index.ts";
import { CacheService } from "#/platform/cache/redis.ts";
import { env } from "#/platform/config/env.ts";
import { logger } from "#/platform/observability/logger.ts";
import { jobDedupeCreate } from "#/platform/queue/job-dedupe.ts";
import { QUEUE_NAME } from "#/platform/queue/queue-names.ts";
import {
	QueueService,
	queueConnectionAwait,
	queueConnectionWatch,
} from "#/platform/queue/rabbitmq.ts";
import {
	SHUTDOWN_SIGNAL,
	SHUTDOWN_STEP,
	shutdownOn,
	shutdownRun,
} from "#/platform/shutdown.ts";
import {
	exampleJobProcess,
	type TExampleJobPayload,
} from "#/worker/job-handler.ts";

const EXIT_OK = 0;
const EXIT_FAILURE = 1;
const PRUNE_INTERVAL_MS = 86_400_000;
const SWEEPER_INTERVAL_MS = 60_000;

const queue = await runtime.runPromise(
	QueueService.use((service) => Effect.succeed(service)),
);

const { client } = await runtime.runPromise(
	CacheService.use((service) => Effect.succeed(service)),
);

const redactedBrokerUrl = connectionUrlRedact(env.RABBITMQ_URL);
logger.info({ broker: redactedBrokerUrl }, "worker waiting for the broker");

const connection = await runtime
	.runPromise(queueConnectionAwait(queue))
	.catch((cause: unknown): never => {
		logger.error({ err: cause }, "worker gave up waiting for the broker");
		process.exit(EXIT_FAILURE);
	});

const stopping = { started: false };

queueConnectionWatch(connection.model, (reason, cause): void => {
	match(stopping.started)
		.with(true, (): void => undefined)
		.otherwise((): void => {
			logger.error({ err: cause, reason }, "worker.broker.lost");
			process.exit(EXIT_FAILURE);
		});
});

const scraper = createApplicationScraper(client);
const texCompiler = createTexCompiler();
const aiProvider = createApplicationAiProvider();
const extractJobPosting = makeExtractJobPosting(aiProvider);
const generateCvAndEmail = makeGenerateCvAndEmail(aiProvider);
const applicationProcessHandler: TJobHandler<
	TApplicationProcessPayload
> = async (payload, message): Promise<void> => {
	const attempt = attemptOf(message);
	const program = applicationProcessJob(payload.applicationId, {
		scraper,
		extractJobPosting,
		generateCvAndEmail,
		compileTexToPdf: texCompiler.compileTexToPdf,
		logger,
		attempt,
		maxAttempts: JOB_RETRY_DEFAULT.maxAttempts,
	});
	await runtime.runPromise(program).catch((cause: unknown): never => {
		const logMeta = { err: cause, applicationId: payload.applicationId };
		logger.error(logMeta, "application.process.handler.failed");
		throw cause;
	});
};

const jobSearchProcessHandler = async (
	payload: TJobSearchProcessPayload,
): Promise<void> => {
	const program = jobSearchProcessJob(payload.jobSearchId);
	await runtime.runPromise(program).catch((cause: unknown): never => {
		const logMeta = { err: cause, jobSearchId: payload.jobSearchId };
		logger.error(logMeta, "job_search.process.handler.failed");
		throw cause;
	});
};

const sweeperState: { timer: ReturnType<typeof setInterval> | null } = {
	timer: null,
};

shutdownOn(
	[SHUTDOWN_SIGNAL.TERM, SHUTDOWN_SIGNAL.INT],
	async (signal): Promise<void> => {
		stopping.started = true;
		logger.info({ signal }, "worker stopping");

		const drained = await shutdownRun({
			logger,
			steps: [
				{
					name: SHUTDOWN_STEP.RUNTIME,
					close: async (): Promise<void> => {
						const activeTimer = sweeperState.timer;
						const hasSweeperTimer = !!activeTimer;
						if (hasSweeperTimer) {
							clearInterval(activeTimer);
							sweeperState.timer = null;
						}
						await scraper.close();
						await runtime.dispose();
					},
				},
			],
		});

		process.exit(drained ? EXIT_OK : EXIT_FAILURE);
	},
);

const dedupe = jobDedupeCreate(client);

await jobWorkerCreate<TExampleJobPayload>({
	name: QUEUE_NAME.EXAMPLE,
	channel: connection.channel,
	handler: exampleJobProcess,
	dedupe,
	onError: (cause, message): void => {
		logger.error(
			{
				err: cause,
				queue: QUEUE_NAME.EXAMPLE,
				messageId: message.properties.messageId,
			},
			"job.consume.failed",
		);
	},
});

await jobWorkerCreate<TApplicationProcessPayload>({
	name: QUEUE_NAME.APPLICATION_PROCESS,
	channel: connection.channel,
	handler: applicationProcessHandler,
	dedupe,
	onError: (cause, message): void => {
		logger.error(
			{
				err: cause,
				queue: QUEUE_NAME.APPLICATION_PROCESS,
				messageId: message.properties.messageId,
			},
			"job.consume.failed",
		);
	},
});

await jobWorkerCreate<TJobSearchProcessPayload>({
	name: QUEUE_NAME.JOB_SEARCH_PROCESS,
	channel: connection.channel,
	handler: jobSearchProcessHandler,
	dedupe,
	onError: (cause, message): void => {
		logger.error(
			{
				err: cause,
				queue: QUEUE_NAME.JOB_SEARCH_PROCESS,
				messageId: message.properties.messageId,
			},
			"job.consume.failed",
		);
	},
});

logger.info({ env: env.NODE_ENV }, "worker started");

const prune = async (): Promise<void> => {
	const removed = await runtime
		.runPromise(activityModule.prune(env.ACTIVITY_RETENTION_DAYS))
		.catch((cause: unknown): number => {
			logger.error({ err: cause }, "activity prune failed");
			return 0;
		});

	logger.info(
		{ removed, retentionDays: env.ACTIVITY_RETENTION_DAYS },
		"activity prune finished",
	);
};

await prune();
const pruneTimer = setInterval((): void => {
	void prune();
}, PRUNE_INTERVAL_MS);
pruneTimer.unref();

const failExpiredApplications = async (): Promise<void> => {
	const program = applicationFailExpiredScheduler();
	await runtime.runPromise(program).catch((cause: unknown): void => {
		const logMeta = { err: cause };
		logger.error(logMeta, "application.fail_expired.scheduler.failed");
	});
};

const failExpiredJobSearches = async (): Promise<void> => {
	const program = jobSearchFailExpiredScheduler();
	await runtime.runPromise(program).catch((cause: unknown): void => {
		const logMeta = { err: cause };
		logger.error(logMeta, "job_search.fail_expired.scheduler.failed");
	});
};

const sweeperTimer = setInterval((): void => {
	void failExpiredApplications();
	void failExpiredJobSearches();
}, SWEEPER_INTERVAL_MS);
sweeperTimer.unref();
sweeperState.timer = sweeperTimer;
