import { usePermissions } from "@app/components/guard/use-permissions";
import { Button } from "@app/components/ui/button";
import { Card, CardContent, CardHeader } from "@app/components/ui/card";
import { CardHeading } from "@app/components/ui/card-heading";
import { Label } from "@app/components/ui/label";
import {
	Select,
	SelectContent,
	SelectTrigger,
	type TSelectOption,
} from "@app/components/ui/select";
import { Skeleton } from "@app/components/ui/skeleton";
import { PERMISSION } from "@app/permissions";
import type { TCvTemplate, TUserProfile } from "@app/schemas";
import { Eye } from "@lucide/solid";
import type { JSX } from "@solidjs/web";
import { type Component, createMemo, createSignal, Show } from "solid-js";
import { toast } from "solid-sonner";
import {
	useCvTemplateList,
	useProfilePreviewCv,
} from "#/routes/_authenticated/profile/_hooks/use-profile.ts";
import { buildCvPreviewHtml } from "#/routes/_authenticated/profile/_utils/cv-preview-html.ts";

type TCvPreviewPanelProps = {
	profile: TUserProfile;
};

export const CvPreviewPanel: Component<TCvPreviewPanelProps> = (
	props,
): JSX.Element => {
	const permissions = usePermissions();
	const requiredPermissions = [PERMISSION.CV_TEMPLATE_READ];
	const canReadTemplates = createMemo((): boolean =>
		permissions.canAll(requiredPermissions),
	);

	const templatesQuery = useCvTemplateList(canReadTemplates);
	const previewMutation = useProfilePreviewCv();

	const [chosenTemplateId, setChosenTemplateId] = createSignal<string | null>(
		null,
	);
	const [previewHtml, setPreviewHtml] = createSignal<string | null>(null);

	const activeTemplates = createMemo((): readonly TCvTemplate[] => {
		const isAllowed = canReadTemplates();
		if (!isAllowed) {
			return [];
		}
		const isQueryReady = !templatesQuery.isPending && !templatesQuery.isError;
		if (!isQueryReady) {
			return [];
		}
		const list = templatesQuery.data ?? [];
		return list.filter((template) => template.isActive);
	});

	const templateOptions = createMemo((): readonly TSelectOption[] =>
		activeTemplates().map((template) => ({
			value: template.id,
			label: template.name,
		})),
	);

	const selectedTemplateId = createMemo((): string => {
		const explicitId = chosenTemplateId();
		const hasExplicitId = !!explicitId;
		if (hasExplicitId) {
			return explicitId;
		}
		const defaultId = props.profile.defaultCvTemplateId;
		const hasDefaultId = !!defaultId;
		if (hasDefaultId) {
			return defaultId;
		}
		const firstTemplate = activeTemplates()[0];
		const hasFirstTemplate = !!firstTemplate;
		if (hasFirstTemplate) {
			return firstTemplate.id;
		}
		return "";
	});

	const handlePreview = async (): Promise<void> => {
		const cvTemplateId = selectedTemplateId();
		const isTemplateMissing = cvTemplateId.length === 0;
		if (isTemplateMissing) {
			toast.error("Select a CV template first.");
			return;
		}

		try {
			const template = await previewMutation.mutate({ cvTemplateId });
			const htmlDocument = buildCvPreviewHtml(props.profile, template);
			setPreviewHtml(htmlDocument);
		} catch (error) {
			const isErrorInstance = error instanceof Error;
			const hasEmptyMessage = !isErrorInstance || error.message.length === 0;
			if (hasEmptyMessage) {
				toast.error("Failed to generate CV preview");
			}
		}
	};

	const hasTemplates = (): boolean => activeTemplates().length > 0;
	const canPreview = (): boolean => selectedTemplateId().length > 0;

	return (
		<Card class="lg:sticky lg:top-6">
			<CardHeader class="flex flex-row items-center justify-between gap-2">
				<CardHeading info="Select a template and render a live HTML preview of your CV.">
					CV Preview
				</CardHeading>
				<Button
					type="button"
					size="sm"
					pending={previewMutation.isPending}
					disabled={!canPreview()}
					onClick={() => void handlePreview()}
				>
					<Eye />
					Preview CV
				</Button>
			</CardHeader>
			<CardContent class="flex flex-col gap-4">
				<Show when={canReadTemplates()}>
					<Show
						when={!templatesQuery.isPending}
						fallback={<Skeleton class="h-9 w-full" />}
					>
						<Show
							when={hasTemplates()}
							fallback={
								<p class="text-sm text-muted-foreground">
									No active CV templates available.
								</p>
							}
						>
							<div class="flex flex-col gap-2">
								<Label for="cv-template-select">Template</Label>
								<Select
									options={templateOptions()}
									value={selectedTemplateId()}
									placeholder="Select a template"
									onChange={(value) => setChosenTemplateId(value)}
								>
									<SelectTrigger id="cv-template-select" class="w-full" />
									<SelectContent />
								</Select>
							</div>
						</Show>
					</Show>
				</Show>

				<Show
					when={previewHtml()}
					keyed
					fallback={
						<div class="flex h-96 items-center justify-center rounded-md border border-dashed text-sm text-muted-foreground">
							Click "Preview CV" to render your CV.
						</div>
					}
				>
					{(html): JSX.Element => (
						<iframe
							title="CV Preview"
							srcdoc={html}
							sandbox="allow-same-origin"
							class="h-[680px] w-full rounded-md border bg-white"
						/>
					)}
				</Show>
			</CardContent>
		</Card>
	);
};
