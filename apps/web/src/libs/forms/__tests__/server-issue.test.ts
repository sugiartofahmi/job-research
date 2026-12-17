import { describe, expect, it } from "vitest";
import { serverIssues } from "#/libs/forms/server-issue.ts";

const MESSAGE = "That email or password is incorrect.";

describe("serverIssues", () => {
	it("is empty while the server has nothing to say", (): void => {
		expect(serverIssues(null)).toEqual([]);
	});

	it("wraps the message the way a field error expects it", (): void => {
		expect(serverIssues(MESSAGE)).toEqual([{ message: MESSAGE }]);
	});
});
