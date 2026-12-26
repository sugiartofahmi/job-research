import { LOGGER_LEVELS } from "@app/logger";
import { userCreateInputSchema } from "@app/schemas";
import { z } from "zod";
import { match, P } from "ts-pattern";
import { authEnvRefine } from "#/platform/config/auth-env-rules.ts";
import {
	blankAsUndefined,
	jsonObjectParse,
	stringListParse,
} from "#/platform/config/env-parsers.ts";
import {
	storageEnvRefine,
	storageEnvShape,
} from "#/platform/config/storage-env-rules.ts";

export const NODE_ENV = {
	DEVELOPMENT: "development",
	TEST: "test",
	PRODUCTION: "production",
} as const;

const URL_PROTOCOL = {
	HTTPS: "https:",
} as const;

const ENV_KEY = {
	BETTER_AUTH_URL: "BETTER_AUTH_URL",
	WEB_ORIGIN: "WEB_ORIGIN",
	METRICS_TOKEN: "METRICS_TOKEN",
} as const;

const ENV_VALIDATION_MESSAGE = {
	HTTPS_REQUIRED: "HTTPS is required in production.",
	METRICS_TOKEN_REQUIRED:
		"METRICS_TOKEN is required in production while METRICS_ENABLED is true, because /metrics is served on the same origin as the application.",
} as const;

type TEnvKey = (typeof ENV_KEY)[keyof typeof ENV_KEY];

const httpsRequire = (
	url: string,
	key: TEnvKey,
	context: z.RefinementCtx,
): void =>
	match(new URL(url).protocol)
		.with(URL_PROTOCOL.HTTPS, (): void => undefined)
		.otherwise((): void => {
			context.addIssue({
				code: "custom",
				path: [key],
				message: ENV_VALIDATION_MESSAGE.HTTPS_REQUIRED,
			});
		});

export const envSchema = z
	.object({
		NODE_ENV: z
			.enum([NODE_ENV.DEVELOPMENT, NODE_ENV.TEST, NODE_ENV.PRODUCTION])
			.default(NODE_ENV.DEVELOPMENT),
		PORT: z.coerce.number().int().default(3001),
		WEB_ORIGIN: z.url().default("http://localhost:5173"),
		WEB_DIST_PATH: z.preprocess(blankAsUndefined, z.string().min(1).optional()),
		LANDING_DIST_PATH: z.preprocess(
			blankAsUndefined,
			z.string().min(1).optional(),
		),
		API_REFERENCE_ENABLED: z.preprocess(
			blankAsUndefined,
			z.stringbool().optional(),
		),
		DATABASE_URL: z.string().min(1),
		REDIS_URL: z.string().min(1),
		RABBITMQ_URL: z.string().min(1),
		...storageEnvShape,
		SMTP_URL: z.string().min(1).default("smtp://localhost:1025"),
		MAIL_FROM: z.string().min(1).default("Standard <no-reply@standard.test>"),
		BETTER_AUTH_URL: z.url(),
		BETTER_AUTH_SECRET: z.string().min(32),
		AUTH_COOKIE_DOMAIN: z.preprocess(
			blankAsUndefined,
			z.string().min(1).optional(),
		),
		AUTH_TRUSTED_ORIGINS: z.string().default("").transform(stringListParse),
		AUTH_JWT_ENABLED: z.preprocess(
			blankAsUndefined,
			z.stringbool().default(false),
		),
		SEED_PASSWORD: z.preprocess(
			blankAsUndefined,
			userCreateInputSchema.shape.password.optional(),
		),
		LOG_LEVEL: z.preprocess(blankAsUndefined, z.enum(LOGGER_LEVELS).optional()),
		LOG_TRANSPORT_TARGET: z.preprocess(
			blankAsUndefined,
			z.string().min(1).optional(),
		),
		LOG_TRANSPORT_OPTIONS: z
			.preprocess(blankAsUndefined, z.string().optional())
			.transform(jsonObjectParse),
		ACTIVITY_RETENTION_DAYS: z.coerce.number().int().positive().default(90),
		RATE_LIMIT_WINDOW_SECONDS: z.coerce.number().int().default(60),
		RATE_LIMIT_MAX: z.coerce.number().int().default(100),
		RATE_LIMIT_TRUSTED_PROXY_IPS: z
			.string()
			.default("")
			.transform(stringListParse),
		TRACING_ENDPOINT: z.preprocess(blankAsUndefined, z.url().optional()),
		TRACING_HEADERS: z
			.preprocess(blankAsUndefined, z.string().optional())
			.transform(jsonObjectParse),
		TRACING_SAMPLE_RATIO: z.preprocess(
			blankAsUndefined,
			z.coerce.number().min(0).max(1).default(1),
		),
		METRICS_ENABLED: z.preprocess(
			blankAsUndefined,
			z.stringbool().default(true),
		),
		METRICS_TOKEN: z.preprocess(
			blankAsUndefined,
			z.string().min(32).optional(),
		),
		GEMINI_API_KEY: z.preprocess(
			blankAsUndefined,
			z.string().min(1).optional(),
		),
		GEMINI_API_KEYS: z.preprocess(
			blankAsUndefined,
			z.string().min(1).optional(),
		),
		SERPER_API_KEY: z.preprocess(
			blankAsUndefined,
			z.string().min(1).optional(),
		),
		SCRAPER_BROWSER_PATH: z.preprocess(
			blankAsUndefined,
			z.string().min(1).optional(),
		),
	})
	.superRefine((env, context): void => {
		authEnvRefine(env, context, env.NODE_ENV === NODE_ENV.PRODUCTION);
		storageEnvRefine(env, context, env.NODE_ENV === NODE_ENV.PRODUCTION);
		match(env.NODE_ENV)
			.with(NODE_ENV.PRODUCTION, (): void => {
				httpsRequire(env.WEB_ORIGIN, ENV_KEY.WEB_ORIGIN, context);
				httpsRequire(env.BETTER_AUTH_URL, ENV_KEY.BETTER_AUTH_URL, context);
				match({ enabled: env.METRICS_ENABLED, token: env.METRICS_TOKEN })
					.with({ enabled: true, token: P.nullish }, (): void => {
						context.addIssue({
							code: "custom",
							path: [ENV_KEY.METRICS_TOKEN],
							message: ENV_VALIDATION_MESSAGE.METRICS_TOKEN_REQUIRED,
						});
					})
					.otherwise((): void => undefined);
			})
			.otherwise((): void => undefined);
	});

export type TEnv = z.infer<typeof envSchema>;

export const apiReferenceEnabledOf = (env: TEnv): boolean =>
	env.API_REFERENCE_ENABLED ?? env.NODE_ENV !== NODE_ENV.PRODUCTION;
