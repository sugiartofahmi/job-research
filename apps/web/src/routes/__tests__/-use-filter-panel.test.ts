import { renderHook } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { describe, expect, it, vi } from "vitest";
import {
	blankToUndefined,
	definedCount,
	type TFilterPanel,
	useFilterPanel,
} from "#/routes/_authenticated/_hooks/use-filter-panel.ts";

type TValues = { role?: string; status?: string };

const EMPTY: TValues = { role: undefined, status: undefined };
const APPLIED: TValues = { role: "admin", status: undefined };

const renderPanel = (
	applied: () => TValues,
	commit: (values: TValues) => void,
): TFilterPanel<TValues> =>
	renderHook(() =>
		useFilterPanel<TValues>({
			applied,
			empty: EMPTY,
			normalize: (values) => ({
				role: blankToUndefined(values.role),
				status: blankToUndefined(values.status),
			}),
			count: (values) => definedCount([values.role, values.status]),
			commit,
		}),
	).result;

describe("useFilterPanel", () => {
	it("counts the filters that are applied, not the ones being edited", (): void => {
		const panel = renderPanel(() => APPLIED, vi.fn());

		panel.onDraftChange({ status: "active" });
		flush();

		expect(panel.activeCount()).toBe(1);
		expect(panel.draft()).toEqual({ role: "admin", status: "active" });
	});

	it("commits the normalized draft and closes", (): void => {
		const commit = vi.fn();
		const panel = renderPanel(() => APPLIED, commit);

		panel.onOpenChange(true);
		panel.onDraftChange({ role: "", status: "active" });
		flush();
		panel.onApply();
		flush();

		expect(commit).toHaveBeenCalledWith({ role: undefined, status: "active" });
		expect(panel.open()).toBe(false);
	});

	it("drops an unsaved draft when the panel opens again", (): void => {
		const [applied, setApplied] = createSignal<TValues>(APPLIED);
		const panel = renderPanel(applied, vi.fn());

		panel.onDraftChange({ status: "active" });
		setApplied({ role: "viewer", status: undefined });
		flush();
		panel.onOpenChange(true);
		flush();

		expect(panel.draft()).toEqual({ role: "viewer", status: undefined });
	});

	it("resets the draft without committing, and clears by committing", (): void => {
		const commit = vi.fn();
		const panel = renderPanel(() => APPLIED, commit);

		panel.onReset();
		flush();
		expect(panel.draft()).toEqual(EMPTY);
		expect(commit).not.toHaveBeenCalled();

		panel.onClear();
		expect(commit).toHaveBeenCalledWith(EMPTY);
	});
});
