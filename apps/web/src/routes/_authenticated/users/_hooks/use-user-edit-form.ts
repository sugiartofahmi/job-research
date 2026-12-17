import {
	type TUser,
	type TUserUpdateInput,
	userUpdateInputSchema,
} from "@app/schemas";
import { useNavigate } from "@tanstack/solid-router";
import type { Accessor } from "solid-js";
import type { z } from "zod";
import {
	type TConfirmedForm,
	useConfirmedForm,
} from "#/routes/_authenticated/_hooks/use-confirmed-form.ts";
import {
	useIsSelf,
	useUserUpdate,
} from "#/routes/_authenticated/users/_hooks/use-users.ts";

const userEditFormSchema = userUpdateInputSchema
	.pick({ name: true, email: true, role: true })
	.required();

type TUserEditFormValues = z.input<typeof userEditFormSchema>;

type TUserEditForm = TConfirmedForm<TUserEditFormValues> & {
	isPending: Accessor<boolean>;
	isSelf: Accessor<boolean>;
};

const userUpdateOf = (
	user: TUser,
	value: TUserEditFormValues,
): TUserUpdateInput => ({
	id: user.id,
	name: value.name,
	role: value.role,
	email:
		value.email.toLowerCase() === user.email.toLowerCase()
			? undefined
			: value.email,
});

export const useUserEditForm = (user: Accessor<TUser>): TUserEditForm => {
	const navigate = useNavigate();
	const userUpdate = useUserUpdate(() => void navigate({ to: "/users" }));
	const isSelf = useIsSelf();

	const confirmed = useConfirmedForm<TUserEditFormValues>({
		get defaultValues(): TUserEditFormValues {
			return { name: user().name, email: user().email, role: user().role };
		},
		schema: userEditFormSchema,
		run: (value): void => void userUpdate.mutate(userUpdateOf(user(), value)),
	});

	return {
		...confirmed,
		isPending: (): boolean => userUpdate.isPending,
		isSelf: (): boolean => isSelf(user().id),
	};
};
