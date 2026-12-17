import type { JSX } from "@solidjs/web";
import { type Component, Show } from "solid-js";
import { ROLE_MESSAGE } from "@app/messages";
import type { TRoleDto } from "@app/schemas";
import { FormPage } from "#/routes/_authenticated/_components/form-page.tsx";
import { RoleEditForm } from "#/routes/_authenticated/roles/_components/role-edit-form.tsx";

type TRolePageProps = {
	role: TRoleDto;
	readOnly: boolean;
	editable: boolean;
};

export const RolePage: Component<TRolePageProps> = (props): JSX.Element => (
	<FormPage
		parentLabel={ROLE_MESSAGE.TITLE}
		parentTo="/roles"
		title={props.role.label}
		description={
			props.readOnly
				? ROLE_MESSAGE.VIEW_DESCRIPTION
				: ROLE_MESSAGE.EDIT_DESCRIPTION
		}
		meta={
			<dl class="flex flex-wrap gap-x-6 gap-y-1 text-xs text-muted-foreground">
				<div class="flex gap-1">
					<dt>{ROLE_MESSAGE.FIELD_KEY}</dt>
					<dd>
						<code>{props.role.key}</code>
					</dd>
				</div>
				<div class="flex gap-1">
					<dt>{ROLE_MESSAGE.COLUMN_MEMBERS}</dt>
					<dd>{props.role.memberCount}</dd>
				</div>
			</dl>
		}
	>
		<Show when={`${props.role.key}-${props.readOnly}`} keyed>
			{(_key): JSX.Element => (
				<RoleEditForm
					role={props.role}
					readOnly={props.readOnly}
					editable={props.editable}
				/>
			)}
		</Show>
	</FormPage>
);
