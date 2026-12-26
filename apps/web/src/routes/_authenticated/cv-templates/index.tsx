import { Guard } from "@app/components/guard/guard";
import { Badge } from "@app/components/ui/badge";
import { Button } from "@app/components/ui/button";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@app/components/ui/table";
import { orDash } from "@app/format";
import { CV_TEMPLATE_MESSAGE } from "@app/messages";
import { PERMISSION } from "@app/permissions";
import type { TCvTemplate } from "@app/schemas";
import { Pencil, Trash2 } from "@lucide/solid";
import type { JSX } from "@solidjs/web";
import { createFileRoute } from "@tanstack/solid-router";
import { type Component, createSignal, For, Show } from "solid-js";
import { checkRoutePermissions } from "#/libs/auth/route-guard.ts";
import { ConfirmDialog } from "#/routes/_authenticated/_components/confirm-dialog.tsx";
import { EmptyState } from "#/routes/_authenticated/_components/empty-state.tsx";
import { PageTitle } from "#/routes/_authenticated/_components/page-title.tsx";
import { useConfirmedAction } from "#/routes/_authenticated/_hooks/use-confirmed-action.ts";
import { CvTemplateFormCard } from "#/routes/_authenticated/cv-templates/_components/cv-template-form-card.tsx";
import {
	cvTemplateListOptions,
	useCvTemplateCreate,
	useCvTemplateDelete,
	useCvTemplateList,
	useCvTemplateUpdate,
} from "#/routes/_authenticated/cv-templates/_hooks/use-cv-templates.ts";
import { ListPageSkeleton } from "#/routes/_components/list-page-skeleton.tsx";

const CvTemplatesPage: Component = (): JSX.Element => {
	const templates = useCvTemplateList();
	const [editingTemplate, setEditingTemplate] =
		createSignal<TCvTemplate | null>(null);
	const [createEpoch, setCreateEpoch] = createSignal(0);

	const createMutation = useCvTemplateCreate(() => {
		setCreateEpoch((prev) => prev + 1);
	});

	const updateMutation = useCvTemplateUpdate(() => {
		setEditingTemplate(null);
	});

	const deleteMutation = useCvTemplateDelete(() => {
		const currentEditing = editingTemplate();
		const isIdle = !currentEditing;
		if (isIdle) {
			return;
		}
		setEditingTemplate(null);
	});

	const deleteConfirm = useConfirmedAction<TCvTemplate>((template) => {
		void deleteMutation.mutate({ id: template.id });
	});

	const formMountKey = (): string => {
		const current = editingTemplate();
		const isEditing = !!current;
		if (isEditing) {
			return current.id;
		}
		const epoch = createEpoch();
		return `create-${epoch}`;
	};

	const isSaving = (): boolean =>
		createMutation.isPending || updateMutation.isPending;

	return (
		<div class="flex flex-col gap-6">
			<PageTitle>{CV_TEMPLATE_MESSAGE.TITLE}</PageTitle>
			<Table>
				<TableHeader>
					<TableRow>
						<TableHead>{CV_TEMPLATE_MESSAGE.COLUMN_KEY}</TableHead>
						<TableHead>{CV_TEMPLATE_MESSAGE.COLUMN_NAME}</TableHead>
						<TableHead>{CV_TEMPLATE_MESSAGE.COLUMN_DESCRIPTION}</TableHead>
						<TableHead>{CV_TEMPLATE_MESSAGE.COLUMN_STATUS}</TableHead>
						<Guard permissions={[PERMISSION.CV_TEMPLATE_MANAGE]}>
							<TableHead class="text-right">
								{CV_TEMPLATE_MESSAGE.COLUMN_ACTIONS}
							</TableHead>
						</Guard>
					</TableRow>
				</TableHeader>
				<TableBody>
					<For
						each={templates()}
						fallback={
							<TableRow>
								<TableCell colspan={5}>
									<EmptyState message={CV_TEMPLATE_MESSAGE.EMPTY} />
								</TableCell>
							</TableRow>
						}
					>
						{(template): JSX.Element => {
							const descriptionLabel = orDash(template.description);
							const statusLabel = template.isActive
								? CV_TEMPLATE_MESSAGE.STATUS_ACTIVE
								: CV_TEMPLATE_MESSAGE.STATUS_INACTIVE;

							return (
								<TableRow>
									<TableCell>
										<code class="text-xs">{template.key}</code>
									</TableCell>
									<TableCell class="font-medium">{template.name}</TableCell>
									<TableCell class="text-muted-foreground">
										{descriptionLabel}
									</TableCell>
									<TableCell>
										<Badge variant={template.isActive ? "default" : "outline"}>
											{statusLabel}
										</Badge>
									</TableCell>
									<Guard permissions={[PERMISSION.CV_TEMPLATE_MANAGE]}>
										<TableCell>
											<div class="flex justify-end gap-2">
												<Button
													type="button"
													variant="outline"
													size="sm"
													onClick={() => setEditingTemplate(template)}
												>
													<Pencil class="size-3.5" />
													{CV_TEMPLATE_MESSAGE.ACTION_EDIT}
												</Button>
												<Button
													type="button"
													variant="outline"
													size="sm"
													disabled={deleteMutation.isPending}
													onClick={() => deleteConfirm.request(template)}
												>
													<Trash2 class="size-3.5" />
													{CV_TEMPLATE_MESSAGE.ACTION_DELETE}
												</Button>
											</div>
										</TableCell>
									</Guard>
								</TableRow>
							);
						}}
					</For>
				</TableBody>
			</Table>
			<Guard permissions={[PERMISSION.CV_TEMPLATE_MANAGE]}>
				<Show when={formMountKey()} keyed>
					{(_key): JSX.Element => (
						<CvTemplateFormCard
							template={editingTemplate()}
							isPending={isSaving()}
							onCancelEdit={() => setEditingTemplate(null)}
							onCreate={(input) => {
								void createMutation.mutate(input);
							}}
							onUpdate={(input) => {
								void updateMutation.mutate(input);
							}}
						/>
					)}
				</Show>
			</Guard>
			<ConfirmDialog
				open={deleteConfirm.open()}
				title={CV_TEMPLATE_MESSAGE.DELETE_CONFIRM_TITLE}
				description={CV_TEMPLATE_MESSAGE.DELETE_CONFIRM_DESCRIPTION}
				confirmLabel={CV_TEMPLATE_MESSAGE.ACTION_DELETE}
				destructive
				onOpenChange={deleteConfirm.onOpenChange}
				onConfirm={deleteConfirm.onConfirm}
			/>
		</div>
	);
};

const CvTemplatesPending: Component = (): JSX.Element => (
	<ListPageSkeleton toolbar={false} pagination={false} columns={5} />
);

export const Route = createFileRoute("/_authenticated/cv-templates/")({
	beforeLoad: checkRoutePermissions({
		permissions: [PERMISSION.CV_TEMPLATE_MANAGE],
	}),
	loader: ({ context }) => {
		const options = cvTemplateListOptions();
		return context.queryClient.ensureQueryData(options);
	},
	component: CvTemplatesPage,
	pendingComponent: CvTemplatesPending,
});
