import type { TPermission } from "@app/permissions";
import type { JSX } from "@solidjs/web";
import {
	type Accessor,
	type Component,
	createContext,
	useContext,
} from "solid-js";

const NO_PERMISSIONS: readonly TPermission[] = [];

const PermissionsContext = createContext<Accessor<readonly TPermission[]>>(
	(): readonly TPermission[] => NO_PERMISSIONS,
);

type TPermissionsProviderProps = {
	permissions: readonly TPermission[];
	children: JSX.Element;
};

export const PermissionsProvider: Component<TPermissionsProviderProps> = (
	props,
): JSX.Element => (
	<PermissionsContext value={(): readonly TPermission[] => props.permissions}>
		{props.children}
	</PermissionsContext>
);

export const useGrantedPermissions = (): Accessor<readonly TPermission[]> =>
	useContext(PermissionsContext);
