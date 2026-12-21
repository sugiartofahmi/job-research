import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { resolveProcessEnvWithSecrets } from "#/platform/config/env-secrets.ts";

describe("resolveProcessEnvWithSecrets", () => {
	it("resolves secret files from directory", () => {
		const tempDir = mkdtempSync(join(tmpdir(), "secrets-"));
		writeFileSync(join(tempDir, "DATABASE_URL"), "postgres://secret-db");

		const resolved = resolveProcessEnvWithSecrets({}, tempDir);
		expect(resolved.DATABASE_URL).toBe("postgres://secret-db");
	});

	it("resolves *_FILE variables", () => {
		const tempDir = mkdtempSync(join(tmpdir(), "secrets-"));
		const secretFilePath = join(tempDir, "my-secret.txt");
		writeFileSync(secretFilePath, "secret-api-key");

		const rawEnv = {
			API_KEY_FILE: secretFilePath,
		};

		const resolved = resolveProcessEnvWithSecrets(rawEnv);
		expect(resolved.API_KEY).toBe("secret-api-key");
	});

	it("does not fail when secrets dir does not exist", () => {
		const resolved = resolveProcessEnvWithSecrets(
			{},
			"/non/existent/path/secrets",
		);
		expect(resolved).toEqual({});
	});
});
