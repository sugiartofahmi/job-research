import { cleanup, render, screen } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { afterEach, describe, expect, it } from "vitest";
import { QrCode } from "../qr-code.tsx";

const FIRST = "otpauth://totp/App:ada@example.com?secret=JBSWY3DPEHPK3PXP";
const SECOND = "otpauth://totp/App:grace@example.com?secret=KRSXG5CTMVRXEZLU";

afterEach(cleanup);

describe("QrCode", () => {
	it("names the image and redraws when the value changes", () => {
		const [value, setValue] = createSignal(FIRST);
		render(() => <QrCode value={value()} size={160} title="Setup code" />);

		const image = screen.getByRole("img", { name: "Setup code" });
		const modules = (): string | null | undefined =>
			image.querySelector("path:last-child")?.getAttribute("d");
		const before = modules();

		expect(image.getAttribute("width")).toBe("160");
		expect(before).toMatch(/^M\d+ \d+h1v1h-1z/);
		setValue(SECOND);
		flush();
		expect(modules()).not.toBe(before);
	});
});
