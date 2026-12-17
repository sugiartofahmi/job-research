import type {
	Atom,
	Observer,
	ReadonlyAtom,
	Subscription,
} from "@tanstack/store";
import type {
	TableAtomOptions,
	TableReactivityBindings,
} from "@tanstack/table-core/reactivity";
import { A } from "@mobily/ts-belt";
import {
	type Accessor,
	createEffect,
	createMemo,
	createRoot,
	createSignal,
	type Owner,
	runWithOwner,
	untrack,
} from "solid-js";

type TListener<TValue> = Observer<TValue> | ((value: TValue) => void);

type TUpdate<TValue> = (previous: TValue) => TValue;

type TSubscribe<TValue> = (listener: TListener<TValue>) => Subscription;

const isUpdate = <TValue>(
	next: TValue | TUpdate<TValue>,
): next is TUpdate<TValue> => typeof next === "function";

const notify = <TValue>(listener: TListener<TValue>, value: TValue): void =>
	typeof listener === "function" ? listener(value) : listener.next?.(value);

const toSubscribe =
	<TValue>(read: Accessor<TValue>, owner: Owner | null): TSubscribe<TValue> =>
	(listener) =>
		runWithOwner(owner, () =>
			createRoot((dispose): Subscription => {
				createEffect(read, (value): void => notify(listener, value), {
					defer: true,
				});
				return { unsubscribe: dispose };
			}),
		);

export const solidReactivity = (
	owner: Owner | null,
): TableReactivityBindings => {
	const subscriptions = new Set<Subscription>();

	return {
		createOptionsStore: false,
		wrapExternalAtoms: true,
		addSubscription: (subscription): void => {
			subscriptions.add(subscription);
		},
		unmount: (): void => {
			A.forEach([...subscriptions], (entry) => entry.unsubscribe());
			subscriptions.clear();
		},
		schedule: (run): void => queueMicrotask(run),
		batch: (run): void => run(),
		untrack,
		createReadonlyAtom: <TValue>(
			compute: () => TValue,
			options?: TableAtomOptions<TValue>,
		): ReadonlyAtom<TValue> => {
			const read = createMemo(compute, {
				equals: options?.compare ?? Object.is,
				lazy: true,
			});
			return { get: read, subscribe: toSubscribe(read, owner) };
		},
		createWritableAtom: <TValue>(
			initial: TValue,
			options?: TableAtomOptions<TValue>,
		): Atom<TValue> => {
			const [read, write] = createSignal<{ value: TValue }>(
				{ value: initial },
				{
					ownedWrite: true,
					equals: (previous, next): boolean =>
						(options?.compare ?? Object.is)(previous.value, next.value),
				},
			);
			const get = (): TValue => read().value;
			const set = (next: TValue | TUpdate<TValue>): void => {
				write((previous) => ({
					value: isUpdate(next) ? next(previous.value) : next,
				}));
			};
			return { get, set, subscribe: toSubscribe(get, owner) };
		},
	};
};
