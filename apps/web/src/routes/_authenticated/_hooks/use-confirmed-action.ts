import { useSelector } from "@tanstack/solid-store";
import { type Accessor, createUniqueId } from "solid-js";
import { match } from "ts-pattern";
import {
	confirmClear,
	confirmRequest,
	confirmRun,
	confirmStore,
} from "#/libs/confirm/confirm-store.ts";

export type TConfirmedAction<TValue> = {
	open: Accessor<boolean>;
	request: (value: TValue) => void;
	onOpenChange: (open: boolean) => void;
	onConfirm: () => void;
};

export const useConfirmedAction = <TValue>(
	run: (value: TValue) => void,
): TConfirmedAction<TValue> => {
	const id = createUniqueId();
	const open = useSelector(
		confirmStore,
		(pending): boolean => pending?.id === id,
	);

	return {
		open,
		request: (value: TValue): void =>
			confirmRequest({ id, run: (): void => run(value) }),
		onOpenChange: (next: boolean): void =>
			match(next)
				.with(false, () => confirmClear())
				.otherwise(() => undefined),
		onConfirm: confirmRun,
	};
};
