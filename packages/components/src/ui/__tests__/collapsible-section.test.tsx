import { cleanup, fireEvent, render, screen } from "@solidjs/testing-library";
import type { JSX } from "@solidjs/web";
import { flush } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CollapsibleSection } from "../collapsible-section.tsx";

const TITLE = "Advanced";
const DESCRIPTION = "Settings most people leave alone";
const BODY = "Section body";
const EXPANDED = "aria-expanded";

describe("CollapsibleSection", () => {
	afterEach(cleanup);

	it("labels the section by its title", (): void => {
		render(
			(): JSX.Element => (
				<CollapsibleSection title={TITLE} description={DESCRIPTION}>
					<p>{BODY}</p>
				</CollapsibleSection>
			),
		);

		expect(screen.getByRole("region", { name: TITLE })).toBeTruthy();
		expect(screen.getByText(DESCRIPTION)).toBeTruthy();
	});

	it("starts collapsed and opens on the trigger", (): void => {
		render(
			(): JSX.Element => (
				<CollapsibleSection title={TITLE}>
					<p>{BODY}</p>
				</CollapsibleSection>
			),
		);

		const trigger = screen.getByRole("button");
		expect(trigger.getAttribute(EXPANDED)).toBe(String(false));
		expect(screen.queryByText(BODY)).toBeNull();

		fireEvent.click(trigger);
		flush();

		expect(trigger.getAttribute(EXPANDED)).toBe(String(true));
		expect(screen.getByText(BODY)).toBeTruthy();
	});

	it("can start open and reports changes when controlled", (): void => {
		const onOpenChange = vi.fn();
		render(
			(): JSX.Element => (
				<CollapsibleSection title={TITLE} open onOpenChange={onOpenChange}>
					<p>{BODY}</p>
				</CollapsibleSection>
			),
		);

		expect(screen.getByText(BODY)).toBeTruthy();

		fireEvent.click(screen.getByRole("button"));
		flush();

		expect(onOpenChange).toHaveBeenCalledWith(false);
		expect(screen.getByText(BODY)).toBeTruthy();
	});
});
