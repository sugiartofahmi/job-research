import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { D } from "@mobily/ts-belt";

export const DEFAULT_SECRETS_DIR = "/run/secrets";
export const FILE_SUFFIX = "_FILE";

const isDirectoryAccessible = (dirPath: string): boolean => {
	const exists = existsSync(dirPath);
	if (!exists) {
		return false;
	}
	const stats = statSync(dirPath);
	return stats.isDirectory();
};

const isFileReadable = (filePath: string): boolean => {
	const exists = existsSync(filePath);
	if (!exists) {
		return false;
	}
	const stats = statSync(filePath);
	return stats.isFile();
};

const isHiddenFile = (fileName: string): boolean => fileName.startsWith(".");

const readSecretFileContent = (filePath: string): string => {
	const content = readFileSync(filePath, "utf8");
	return content.trim();
};

export const resolveProcessEnvWithSecrets = (
	rawEnv: NodeJS.ProcessEnv,
	secretsDir = DEFAULT_SECRETS_DIR,
): Record<string, string | undefined> => {
	const resolved: Record<string, string | undefined> = { ...rawEnv };
	const isSecretsDirPresent = isDirectoryAccessible(secretsDir);

	if (isSecretsDirPresent) {
		const files = readdirSync(secretsDir);
		for (const file of files) {
			const isHidden = isHiddenFile(file);
			if (!isHidden) {
				const filePath = join(secretsDir, file);
				const isFile = isFileReadable(filePath);
				if (isFile) {
					const secretValue = readSecretFileContent(filePath);
					const hasValue = secretValue.length > 0;
					if (hasValue) {
						const existingValue = resolved[file];
						const isExistingEmpty =
							existingValue === undefined || existingValue === "";
						if (isExistingEmpty) {
							resolved[file] = secretValue;
						}
					}
				}
			}
		}
	}

	const entries = D.toPairs(resolved);
	for (const [key, value] of entries) {
		const endsWithFile = key.endsWith(FILE_SUFFIX);
		if (endsWithFile) {
			const targetKey = key.slice(0, -FILE_SUFFIX.length);
			const hasTargetKey =
				resolved[targetKey] !== undefined && resolved[targetKey] !== "";
			if (!hasTargetKey) {
				const filePath = value;
				const hasFilePath = filePath !== undefined && filePath !== "";
				if (hasFilePath) {
					const isFile = isFileReadable(filePath);
					if (isFile) {
						const secretValue = readSecretFileContent(filePath);
						const hasValue = secretValue.length > 0;
						if (hasValue) {
							resolved[targetKey] = secretValue;
						}
					}
				}
			}
		}
	}

	return resolved;
};
