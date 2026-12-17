import { PermissionsProvider } from "@app/components/guard/permissions-provider";
import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import { useSession } from "#/libs/auth/use-session.ts";

type TAppPermissionsProps = {
	children: JSX.Element;
};

export const AppPermissions: Component<TAppPermissionsProps> = (
	props,
): JSX.Element => {
	const session = useSession();

	return (
		<PermissionsProvider permissions={session()?.permissions ?? []}>
			{props.children}
		</PermissionsProvider>
	);
};
