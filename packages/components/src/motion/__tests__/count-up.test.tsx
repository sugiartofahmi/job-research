import { cleanup, render, screen } from "@solidjs/testing-library";
import type { JSX } from "@solidjs/web";
import { createSignal } from "solid-js";
import { afterEach, describe, expect, it } from "vitest";
import { CountUp } from "../count-up.tsx";

const TARGET = 42;
const WAIT = { timeout: 3000 } as const;

describe("CountUp", () => {
	afterEach(cleanup);

	it("counts from zero up to the value", async (): Promise<void> => {
		render((): JSX.Element => <CountUp value={TARGET} />);

		expect(screen.getByText(String(0))).toBeTruthy();
		expect(
			await screen.findByText(String(TARGET), undefined, WAIT),
		).toBeTruthy();
	});

	it("counts on to a new value without remounting", async (): Promise<void> => {
		const [value, setValue] = createSignal(TARGET);
		render((): JSX.Element => <CountUp value={value()} />);
		const element = await screen.findByText(String(TARGET), undefined, WAIT);

		setValue(TARGET * 2);

		expect(await screen.findByText(String(TARGET * 2), undefined, WAIT)).toBe(
			element,
		);
	});
});
