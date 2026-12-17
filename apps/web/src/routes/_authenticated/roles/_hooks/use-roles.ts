import { ROLE_MESSAGE } from "@app/messages";
import type { UseMutationResult } from "@tanstack/solid-query";
import type { Accessor } from "solid-js";
import { orpc } from "#/libs/orpc/client.ts";
import { useProcedureMutation } from "#/libs/orpc/procedure-mutation.ts";
import {
	procedureQueryOptions,
	type TProcedureQueryOptions,
	useLoadedData,
} from "#/libs/orpc/procedure-query.ts";
import type {
	TClientErrors,
	TClientInputs,
	TClientOutputs,
} from "#/libs/orpc/types.ts";

type TRoleIn = TClientInputs["role"];
type TRoleOut = TClientOutputs["role"];
type TRoleErr = TClientErrors["role"];

const roleKeys = (): readonly (readonly unknown[])[] => [orpc.role.key()];

export const roleListOptions = (): TProcedureQueryOptions<
	TRoleOut["list"],
	TRoleErr["list"]
> => procedureQueryOptions(orpc.role.list, undefined);

export const roleGetOptions = (
	key: string,
): TProcedureQueryOptions<TRoleOut["get"], TRoleErr["get"]> =>
	procedureQueryOptions(orpc.role.get, { key });

export const useRoleList = (): Accessor<TRoleOut["list"]> =>
	useLoadedData(roleListOptions);

export const useRoleGet = (key: Accessor<string>): Accessor<TRoleOut["get"]> =>
	useLoadedData(() => roleGetOptions(key()));

export const useRoleCreate = (
	onDone: () => void,
): UseMutationResult<
	TRoleOut["create"],
	TRoleErr["create"],
	TRoleIn["create"]
> =>
	useProcedureMutation(orpc.role.create, {
		message: ROLE_MESSAGE.CREATED,
		invalidates: roleKeys(),
		onDone,
	});

export const useRoleUpdate = (
	onDone: () => void,
): UseMutationResult<
	TRoleOut["update"],
	TRoleErr["update"],
	TRoleIn["update"]
> =>
	useProcedureMutation(orpc.role.update, {
		message: ROLE_MESSAGE.UPDATED,
		invalidates: roleKeys(),
		onDone,
	});

export const useRoleDelete = (): UseMutationResult<
	TRoleOut["remove"],
	TRoleErr["remove"],
	TRoleIn["remove"]
> =>
	useProcedureMutation(orpc.role.remove, {
		message: ROLE_MESSAGE.DELETED,
		invalidates: roleKeys(),
	});
