import { cleanup, render, screen } from "@solidjs/testing-library";
import { MotionGlobalConfig, stagger } from "motion";
import { createSignal, flush, For, Show } from "solid-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	motion,
	MotionConfig,
	Presence,
	type TMotionVariants,
} from "../index.ts";

const VARIANTS: TMotionVariants = {
	hidden: { opacity: 0, y: 12 },
	visible: { opacity: 1, y: 0 },
};

const warned = vi.fn();

beforeEach(() => {
	MotionGlobalConfig.skipAnimations = true;
	warned.mockClear();
	vi.spyOn(console, "warn").mockImplementation(warned);
	vi.spyOn(console, "error").mockImplementation(warned);
});

afterEach(() => {
	cleanup();
	expect(warned.mock.calls).toEqual([]);
	vi.restoreAllMocks();
	vi.unstubAllGlobals();
	MotionGlobalConfig.skipAnimations = false;
});

describe("motion", () => {
	it("starts from the initial variant and ends on the animated one", async () => {
		render(() => (
			<motion.div
				data-testid="box"
				class="card"
				variants={VARIANTS}
				initial="hidden"
				animate="visible"
			>
				text
			</motion.div>
		));

		const box = screen.getByTestId("box");
		expect(box.className).toBe("card");
		expect(box.style.opacity).toBe("0");
		expect(box.style.transform).toBe("translateY(12px)");
		await vi.waitFor(() => expect(box.style.opacity).toBe("1"));
		expect(box.style.transform).toBe("none");
	});

	it("plays no entrance when initial is false", () => {
		render(() => (
			<motion.span data-testid="box" initial={false} animate={{ opacity: 1 }} />
		));
		expect(screen.getByTestId("box").style.opacity).toBe("1");
	});

	it("follows a changed target", async () => {
		const [visible, setVisible] = createSignal(false);
		render(() => (
			<motion.span
				data-testid="box"
				initial={false}
				animate={{ opacity: visible() ? 1 : 0 }}
			/>
		));

		const box = screen.getByTestId("box");
		expect(box.style.opacity).toBe("0");
		setVisible(true);
		flush();
		await vi.waitFor(() => expect(box.style.opacity).toBe("1"));
	});

	it("passes variants down and staggers the children", async () => {
		MotionGlobalConfig.skipAnimations = false;
		render(() => (
			<MotionConfig transition={{ duration: 0.01 }}>
				<motion.div
					initial="hidden"
					animate="visible"
					variants={{
						hidden: {},
						visible: { transition: { delayChildren: stagger(0.4) } },
					}}
				>
					<For each={["first", "second"]}>
						{(name) => <motion.div data-testid={name} variants={VARIANTS} />}
					</For>
				</motion.div>
			</MotionConfig>
		));

		const second = screen.getByTestId("second");
		expect(second.style.opacity).toBe("0");
		await vi.waitFor(() =>
			expect(screen.getByTestId("first").style.opacity).toBe("1"),
		);
		expect(second.style.opacity).toBe("0");
		await vi.waitFor(() => expect(second.style.opacity).toBe("1"));
	});

	it("applies movement at once when reduced motion is on", () => {
		vi.stubGlobal("matchMedia", () => ({ matches: true }));
		render(() => (
			<motion.div data-testid="box" initial={{ y: 12 }} animate={{ y: 0 }} />
		));
		expect(screen.getByTestId("box").style.transform).toBe("translateY(0px)");
	});
});

describe("Presence", () => {
	it("keeps a leaving element until its exit ends", async () => {
		MotionGlobalConfig.skipAnimations = false;
		const [open, setOpen] = createSignal(true);
		render(() => (
			<Presence initial={false}>
				<Show when={open()}>
					<motion.p
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						transition={{ duration: 0.05 }}
					>
						message
					</motion.p>
				</Show>
			</Presence>
		));

		const message = screen.getByText("message");
		expect(message.style.opacity).toBe("1");
		setOpen(false);
		flush();
		expect(message.isConnected).toBe(true);
		await vi.waitFor(() => expect(message.isConnected).toBe(false));
	});

	it("keeps the order of a list while an item leaves", async () => {
		MotionGlobalConfig.skipAnimations = false;
		const [items, setItems] = createSignal(["a", "b", "c"]);
		render(() => (
			<ul>
				<Presence reflow>
					<For each={items()}>
						{(item) => (
							<motion.li exit={{ opacity: 0 }} transition={{ duration: 0.05 }}>
								{item}
							</motion.li>
						)}
					</For>
				</Presence>
			</ul>
		));

		const texts = (): (string | null)[] =>
			screen.getAllByRole("listitem").map((node) => node.textContent);
		setItems(["a", "c", "d"]);
		flush();
		expect(texts()).toEqual(["a", "b", "c", "d"]);
		await vi.waitFor(() => expect(texts()).toEqual(["a", "c", "d"]));
	});

	it("removes an element without an exit at once", () => {
		const [open, setOpen] = createSignal(true);
		render(() => (
			<Presence>
				<Show when={open()}>
					<p>plain</p>
				</Show>
			</Presence>
		));
		setOpen(false);
		flush();
		expect(screen.queryByText("plain")).toBeNull();
	});
});
