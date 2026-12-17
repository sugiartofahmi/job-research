import { MOTION_STAGGER } from "@app/components/motion/motion-tokens";
import { Stagger, StaggerItem } from "@app/components/motion/stagger";
import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
} from "@app/components/ui/card";
import { Checkbox } from "@app/components/ui/checkbox";
import { Label } from "@app/components/ui/label";
import { PERMISSION_LABEL } from "@app/messages";
import type { TPermission } from "@app/permissions";
import { A } from "@mobily/ts-belt";
import type { JSX } from "@solidjs/web";
import { type Component, For } from "solid-js";
import { PERMISSION_GROUPS } from "#/routes/_authenticated/roles/_constants/permission-groups.ts";
import { permissionsToggle } from "#/routes/_authenticated/roles/_utils/permissions-toggle.ts";

type TPermissionChecklistProps = {
	value: readonly TPermission[];
	onChange: (next: readonly TPermission[]) => void;
	disabled?: boolean;
};

const checkboxId = (permission: TPermission): string =>
	`permission-${permission}`;

export const PermissionChecklist: Component<TPermissionChecklistProps> = (
	props,
): JSX.Element => (
	<Stagger class="grid gap-4 sm:grid-cols-2" interval={MOTION_STAGGER.TIGHT}>
		<For each={PERMISSION_GROUPS}>
			{(group): JSX.Element => (
				<StaggerItem>
					<Card class="h-full gap-3 py-4 shadow-none transition-colors hover:border-primary/30">
						<CardHeader class="px-4">
							<CardTitle class="text-xs font-medium uppercase tracking-wide text-muted-foreground">
								{group.resource}
							</CardTitle>
						</CardHeader>
						<CardContent class="flex flex-col gap-2 px-4">
							<For each={group.permissions}>
								{(permission): JSX.Element => (
									<div class="flex items-center gap-2 text-sm">
										<Checkbox
											id={checkboxId(permission)}
											checked={A.includes(props.value, permission)}
											disabled={props.disabled}
											onChange={(checked) =>
												props.onChange(
													permissionsToggle(props.value, permission, checked),
												)
											}
										/>
										<Label for={checkboxId(permission)}>
											{PERMISSION_LABEL[permission]}
										</Label>
										<code class="ml-auto text-xs text-muted-foreground">
											{permission}
										</code>
									</div>
								)}
							</For>
						</CardContent>
					</Card>
				</StaggerItem>
			)}
		</For>
	</Stagger>
);
