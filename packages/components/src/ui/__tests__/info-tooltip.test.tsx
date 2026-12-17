import { cleanup, fireEvent, render, screen } from "@solidjs/testing-library";
import type { JSX } from "@solidjs/web";
import { afterEach, describe, expect, it } from "vitest";
import { UI_MESSAGE } from "../../lib/messages.ts";
import { InfoTooltip } from "../info-tooltip.tsx";

const CONTENT = "Used to sign in";
const CUSTOM_LABEL = "About the email";

describe("InfoTooltip", () => {
	afterEach(cleanup);

	it("names the button from the package messages", (): void => {
		render((): JSX.Element => <InfoTooltip content={CONTENT} />);

		const button = screen.getByRole("button", { name: UI_MESSAGE.MORE_INFO });
		expect(button.getAttribute("type")).toBe("button");
	});

	it("accepts a more specific accessible label", (): void => {
		render(
			(): JSX.Element => <InfoTooltip content={CONTENT} label={CUSTOM_LABEL} />,
		);

		expect(screen.getByRole("button", { name: CUSTOM_LABEL })).toBeTruthy();
	});

	it("reveals the tooltip once the button takes focus", async (): Promise<void> => {
		render((): JSX.Element => <InfoTooltip content={CONTENT} />);
		expect(screen.queryByRole("tooltip")).toBeNull();

		fireEvent.focus(screen.getByRole("button", { name: UI_MESSAGE.MORE_INFO }));

		expect((await screen.findByRole("tooltip")).textContent).toBe(CONTENT);
	});

	it("opens on a tap, where a touch screen has no hover", async (): Promise<void> => {
		render((): JSX.Element => <InfoTooltip content={CONTENT} />);

		fireEvent.click(screen.getByRole("button", { name: UI_MESSAGE.MORE_INFO }));

		expect((await screen.findByRole("tooltip")).textContent).toBe(CONTENT);
	});
});
