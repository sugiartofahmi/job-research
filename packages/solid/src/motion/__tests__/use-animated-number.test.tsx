import { cleanup, render, screen } from "@solidjs/testing-library";
import type { JSX } from "@solidjs/web";
import { type Component, createSignal, flush } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { type TMotionTransition, useAnimatedNumber } from "../index.ts";

const TARGET = 40;
const NEXT_TARGET = 80;
const SLOW: TMotionTransition = { duration: 0.3, ease: "linear" };
const WAIT = { timeout: 3000 } as const;

type TCounterProps = {
	value: number;
	onShow?: (shown: number) => void;
};

const Counter: Component<TCounterProps> = (props): JSX.Element => {
	const shown = useAnimatedNumber((): number => props.value, SLOW);
	const report = (): number => {
		props.onShow?.(shown());
		return shown();
	};
	return <output>{report()}</output>;
};

const shownNumber = (): number =>
	Number(screen.getByRole("status").textContent);

const setReducedMotion = (matches: boolean): void => {
	vi.stubGlobal("matchMedia", vi.fn().mockReturnValue({ matches }));
};

describe("useAnimatedNumber", () => {
	afterEach((): void => {
		cleanup();
		vi.unstubAllGlobals();
	});

	it("passes through the numbers between zero and the value", async (): Promise<void> => {
		render((): JSX.Element => <Counter value={TARGET} />);
		expect(shownNumber()).toBe(0);

		await vi.waitFor((): void => {
			expect(shownNumber()).toBeGreaterThan(0);
			expect(shownNumber()).toBeLessThan(TARGET);
		}, WAIT);
		await vi.waitFor((): void => {
			expect(shownNumber()).toBe(TARGET);
		}, WAIT);
	});

	it("continues from the number on screen when the value changes", async (): Promise<void> => {
		const [value, setValue] = createSignal(TARGET);
		render((): JSX.Element => <Counter value={value()} />);
		await vi.waitFor((): void => {
			expect(shownNumber()).toBe(TARGET);
		}, WAIT);

		setValue(NEXT_TARGET);
		flush();

		expect(shownNumber()).toBe(TARGET);
		await vi.waitFor((): void => {
			expect(shownNumber()).toBe(NEXT_TARGET);
		}, WAIT);
	});

	it("skips the numbers in between when motion is reduced", async (): Promise<void> => {
		setReducedMotion(true);
		const onShow = vi.fn();
		render((): JSX.Element => <Counter value={TARGET} onShow={onShow} />);

		await vi.waitFor((): void => {
			expect(shownNumber()).toBe(TARGET);
		}, WAIT);

		expect(onShow.mock.calls).toEqual([[0], [TARGET]]);
	});
});
