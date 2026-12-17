import { cleanup, render, screen } from "@solidjs/testing-library";
import type { ComponentProps, JSX } from "@solidjs/web";
import { afterEach, describe, expect, it } from "vitest";
import { Button } from "../button.tsx";

const LABEL = "Save";
const PATH = "/notes";

describe("Button", () => {
	afterEach(cleanup);

	it("stays enabled and idle by default", (): void => {
		render((): JSX.Element => <Button>{LABEL}</Button>);

		const button = screen.getByRole("button", { name: LABEL });
		expect(button.hasAttribute("disabled")).toBe(false);
		expect(button.getAttribute("aria-busy")).toBeNull();
	});

	it("disables itself and shows a spinner while pending", (): void => {
		render((): JSX.Element => <Button pending>{LABEL}</Button>);

		const button = screen.getByRole("button", { name: LABEL });
		expect(button.hasAttribute("disabled")).toBe(true);
		expect(button.getAttribute("aria-busy")).toBe("true");
		expect(button.querySelector("[data-spinner]")).not.toBeNull();
	});

	it("renders as another element and keeps its look", (): void => {
		render(
			(): JSX.Element => (
				<Button
					variant="outline"
					as={(link: ComponentProps<"a">): JSX.Element => (
						<a href={PATH} {...link} />
					)}
				>
					{LABEL}
				</Button>
			),
		);

		const link = screen.getByRole("link", { name: LABEL });
		expect(link.getAttribute("href")).toBe(PATH);
		expect(link.dataset.variant).toBe("outline");
		expect(link.className).toContain("border");
	});
});
