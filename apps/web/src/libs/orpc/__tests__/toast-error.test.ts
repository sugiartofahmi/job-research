import { toast } from "solid-sonner";
import { describe, expect, it, vi } from "vitest";
import { toastError } from "#/libs/orpc/toast-error.ts";

vi.mock("solid-sonner", () => ({
	toast: { error: vi.fn() },
}));

describe("toastError", () => {
	it("shows the error's message as a toast", (): void => {
		toastError(new Error("The note was changed by someone else."));

		expect(toast.error).toHaveBeenCalledWith(
			"The note was changed by someone else.",
		);
	});
});
