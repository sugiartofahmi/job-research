import { A } from "@mobily/ts-belt";
import { describe, expect, it } from "vitest";
import { violationsFor } from "./architecture-check.ts";

const rulesOf = (file: string, source: string): readonly string[] =>
	A.map(violationsFor(file, source), (violation) => violation.rule);

describe("fail-closed behaviour", () => {
	it("allows index.ts to sit at the module root as its surface", () => {
		expect(
			rulesOf("user/index.ts", 'export { a } from "#/user/domain/user.ts";'),
		).toEqual([]);
	});

	it("rejects a helper dropped at the module root, which would bypass the layer rules", () => {
		expect(
			rulesOf(
				"user/helpers.ts",
				'import { a } from "#/user/infrastructure/user-repository.ts";',
			),
		).toContain("module-layer");
	});

	it("rejects a directory inside a module that is not a layer", () => {
		expect(
			rulesOf(
				"user/helpers/format.ts",
				'import { a } from "#/user/domain/user.ts";',
			),
		).toContain("module-layer");
	});

	it("leaves a file inside a real layer alone", () => {
		expect(
			rulesOf(
				"user/application/user-create.ts",
				'import { a } from "#/user/domain/user.ts";',
			),
		).toEqual([]);
	});

	it("rejects a top-level directory that is neither a module nor an area", () => {
		expect(rulesOf("billing/domain/plan.ts", "")).toEqual([
			"unclassified-path",
		]);
	});

	it("rejects an import that lands somewhere it does not know", () => {
		expect(
			rulesOf(
				"user/domain/user.ts",
				'import { a } from "#/billing/domain/plan.ts";',
			),
		).toEqual(["unclassified-path"]);
	});

	it("rejects a relative path that escapes the file's own directory", () => {
		expect(
			rulesOf(
				"user/domain/user.ts",
				'import { a } from "../../role/domain/role.ts";',
			),
		).toEqual(["path-escape"]);
	});

	it("allows a sibling import inside the same directory", () => {
		expect(
			rulesOf(
				"platform/db/tables/activity.ts",
				'import { user } from "./auth.ts";',
			),
		).toEqual([]);
	});
});

describe("evasion shapes", () => {
	it("classifies a specifier by where it lands, not by its first segment", () => {
		expect(
			rulesOf(
				"shared/errors.ts",
				'import { a } from "#/user/../platform/db/client.ts";',
			),
		).toEqual(["area-boundary"]);
	});

	it("rejects a dotted detour that leaves the directory", () => {
		expect(
			rulesOf(
				"user/domain/user.ts",
				'import { a } from "./../application/to-user-dto.ts";',
			),
		).toEqual(["path-escape"]);
	});

	it("rejects a dynamic import that climbs out", () => {
		expect(
			rulesOf(
				"user/domain/user.ts",
				'const m = await import("../application/to-user-dto.ts");',
			),
		).toEqual(["path-escape"]);
	});

	it("rejects a re-export that climbs out", () => {
		expect(
			rulesOf(
				"user/domain/user.ts",
				'export * from "../../role/domain/role.ts";',
			),
		).toEqual(["path-escape"]);
	});

	it("rejects an absolute specifier that climbs out of src", () => {
		expect(
			rulesOf("user/domain/user.ts", 'import { a } from "#/../scripts/x.ts";'),
		).toEqual(["path-escape"]);
	});

	it("reads a specifier split across lines the same as one on a line", () => {
		expect(
			rulesOf(
				"activity/domain/activity.ts",
				'import { a } from\n\t"#/user/domain/user.ts";',
			),
		).toEqual(["module-isolation"]);
	});

	it("rejects a dynamic import it cannot read", () => {
		expect(
			rulesOf("user/domain/user.ts", "const m = await import(name);"),
		).toEqual(["unchecked-specifier"]);
	});
});
