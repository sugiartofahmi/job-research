import { Layer, ManagedRuntime } from "effect";
import { activityModule } from "#/activity/index.ts";
import { applicationModule } from "#/application/index.ts";
import { authModule } from "#/auth/index.ts";
import { creditModule } from "#/credit/index.ts";
import { cvTemplateModule } from "#/cv-template/index.ts";
import { healthModule } from "#/health/index.ts";
import { jobSearchModule } from "#/job-search/index.ts";
import { cacheServiceLayer } from "#/platform/cache/redis.ts";
import { dbServiceLayer } from "#/platform/db/db-service.ts";
import { mailServiceLayer } from "#/platform/mail/mailer.ts";
import { queueServiceLayer } from "#/platform/queue/rabbitmq.ts";
import { storageServiceLayer } from "#/platform/storage/storage-service.ts";
import { profileModule } from "#/profile/index.ts";
import { roleModule } from "#/role/index.ts";
import { userModule } from "#/user/index.ts";

const platformLayer = Layer.mergeAll(
	dbServiceLayer,
	cacheServiceLayer,
	queueServiceLayer,
	mailServiceLayer,
	storageServiceLayer,
);

const moduleLayer = Layer.mergeAll(
	healthModule.layer,
	activityModule.layer,
	roleModule.layer,
	creditModule.layer,
	cvTemplateModule.layer,
	profileModule.layer,
	jobSearchModule.layer,
	applicationModule.layer,
);

export const AppLayer = userModule.layer.pipe(
	Layer.provideMerge(authModule.layer),
	Layer.provideMerge(moduleLayer),
	Layer.provideMerge(platformLayer),
);

export const appMemoMap = Layer.makeMemoMapUnsafe();

export const runtime = ManagedRuntime.make(AppLayer, { memoMap: appMemoMap });

export type TAppRuntime = typeof runtime;

export type TAppRuntimeServices = Layer.Success<typeof AppLayer>;
