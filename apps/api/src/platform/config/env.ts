import { envSchema, type TEnv } from "#/platform/config/env-schema.ts";
import { resolveProcessEnvWithSecrets } from "#/platform/config/env-secrets.ts";

export type { TEnv } from "#/platform/config/env-schema.ts";

let parsed: TEnv | null = null;

const envRead = (): TEnv => {
	const resolvedEnv = resolveProcessEnvWithSecrets(process.env);
	parsed ??= envSchema.parse(resolvedEnv);
	return parsed;
};

export const env: TEnv = new Proxy({} as TEnv, {
	get: (_target, key: string): unknown => envRead()[key as keyof TEnv],
});
