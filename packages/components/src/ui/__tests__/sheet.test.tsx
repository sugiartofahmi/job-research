import { cleanup, render, screen } from "@solidjs/testing-library";
import type { JSX } from "@solidjs/web";
import { afterEach, describe, expect, it, vi } from "vitest";
import { UI_MESSAGE } from "../../lib/messages.ts";
import { AlertDialog } from "../alert-dialog.tsx";
import { Sheet, SheetContent, SheetTitle } from "../sheet.tsx";
import { press } from "./press.ts";

const TITLE = "Navigation";

describe("Sheet", () => {
	afterEach(cleanup);

	it("stays a plain dialog beside an alert dialog", (): void => {
		render(
			(): JSX.Element => (
				<>
					<AlertDialog />
					<Sheet open>
						<SheetContent>
							<SheetTitle>{TITLE}</SheetTitle>
						</SheetContent>
					</Sheet>
				</>
			),
		);

		expect(screen.getByRole("dialog", { name: TITLE })).toBeTruthy();
		expect(screen.queryByRole("alertdialog")).toBeNull();
	});

	it("asks to close from its close button", (): void => {
		const onOpenChange = vi.fn();
		render(
			(): JSX.Element => (
				<Sheet open onOpenChange={onOpenChange}>
					<SheetContent>
						<SheetTitle>{TITLE}</SheetTitle>
					</SheetContent>
				</Sheet>
			),
		);

		press(screen.getByRole("button", { name: UI_MESSAGE.CLOSE }));

		expect(onOpenChange).toHaveBeenCalledWith(false);
	});
});
