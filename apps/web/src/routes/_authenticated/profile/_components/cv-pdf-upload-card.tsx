import { Badge } from "@app/components/ui/badge";
import { Button } from "@app/components/ui/button";
import { Card, CardContent, CardHeader } from "@app/components/ui/card";
import { CardHeading } from "@app/components/ui/card-heading";
import { Input } from "@app/components/ui/input";
import { Label } from "@app/components/ui/label";
import { CREDIT_COST, type TCvContent } from "@app/schemas";
import { FileText, Upload } from "@lucide/solid";
import type { JSX } from "@solidjs/web";
import { type Component, createSignal, Show } from "solid-js";
import { toast } from "solid-sonner";
import { useProfileParseCv } from "#/routes/_authenticated/profile/_hooks/use-profile.ts";

type TCvPdfUploadCardProps = {
	disabled?: boolean;
	hasRawCv?: boolean;
	onParsed?: (content: TCvContent) => void;
};

const extractBase64Payload = (dataUrl: string): string => {
	const commaIndex = dataUrl.indexOf(",");
	const hasPrefix = commaIndex >= 0;
	if (hasPrefix) {
		return dataUrl.slice(commaIndex + 1);
	}
	return dataUrl;
};

const readFileAsBase64 = (file: File): Promise<string> =>
	new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onload = (): void => {
			const rawResult = reader.result;
			const isStringResult = typeof rawResult === "string";
			if (!isStringResult) {
				reject(new Error("Unexpected file reader result"));
				return;
			}
			const base64 = extractBase64Payload(rawResult);
			const isEmptyPayload = base64.length === 0;
			if (isEmptyPayload) {
				reject(new Error("Selected PDF file is empty"));
				return;
			}
			resolve(base64);
		};
		reader.onerror = (): void => {
			const readerError = reader.error;
			const hasReaderError = !!readerError;
			if (hasReaderError) {
				reject(readerError);
				return;
			}
			reject(new Error("Failed to read PDF file"));
		};
		reader.readAsDataURL(file);
	});

const isPdfFile = (file: File): boolean => {
	const isPdfMime = file.type === "application/pdf";
	const lowerName = file.name.toLowerCase();
	const hasPdfExtension = lowerName.endsWith(".pdf");
	return isPdfMime || hasPdfExtension;
};

export const CvPdfUploadCard: Component<TCvPdfUploadCardProps> = (
	props,
): JSX.Element => {
	const [selectedFile, setSelectedFile] = createSignal<File | null>(null);
	const [isReadingFile, setIsReadingFile] = createSignal(false);
	const parseCvMutation = useProfileParseCv();

	let fileInputRef: HTMLInputElement | undefined;

	const isBusy = (): boolean => isReadingFile() || parseCvMutation.isPending;

	const handleFileChange = (event: Event): void => {
		const target = event.currentTarget as HTMLInputElement;
		const fileList = target.files;
		const firstFile = fileList?.[0];
		const isFileMissing = !firstFile;
		if (isFileMissing) {
			return;
		}
		const isValidPdf = isPdfFile(firstFile);
		if (!isValidPdf) {
			toast.error("Please select a valid PDF file.");
			target.value = "";
			return;
		}
		setSelectedFile(firstFile);
	};

	const handleUploadAndParse = async (): Promise<void> => {
		const file = selectedFile();
		const isFileMissing = !file;
		if (isFileMissing) {
			fileInputRef?.click();
			return;
		}

		setIsReadingFile(true);
		let pdfBase64 = "";
		try {
			pdfBase64 = await readFileAsBase64(file);
		} catch (error) {
			const isErrorInstance = error instanceof Error;
			const message = isErrorInstance
				? error.message
				: "Failed to read PDF file";
			toast.error(message);
			setIsReadingFile(false);
			return;
		}
		setIsReadingFile(false);

		try {
			const parsedContent = await parseCvMutation.mutate({
				pdfBase64,
				fileName: file.name,
			});
			setSelectedFile(null);
			const hasFileInput = !!fileInputRef;
			if (hasFileInput) {
				fileInputRef.value = "";
			}
			const onParsed = props.onParsed;
			const hasOnParsed = !!onParsed;
			if (hasOnParsed) {
				onParsed(parsedContent);
			}
		} catch (error) {
			const isErrorInstance = error instanceof Error;
			const hasEmptyMessage = !isErrorInstance || error.message.length === 0;
			if (hasEmptyMessage) {
				toast.error("Failed to parse CV PDF");
			}
		}
	};

	const creditLabel = (): string => {
		const cost = CREDIT_COST.PARSE_CV;
		const isSingular = cost === 1;
		return isSingular ? `${cost} credit` : `${cost} credits`;
	};

	return (
		<Card>
			<CardHeader class="flex flex-row items-center justify-between gap-2">
				<CardHeading info="Upload a PDF resume to automatically extract and fill your profile fields.">
					Import CV from PDF
				</CardHeading>
				<Badge variant="outline">{creditLabel()}</Badge>
			</CardHeader>
			<CardContent class="flex flex-col gap-4">
				<div class="flex flex-col gap-2">
					<Label for="cv-pdf-input">Resume PDF</Label>
					<div class="flex flex-col gap-3 sm:flex-row sm:items-center">
						<Input
							ref={fileInputRef}
							id="cv-pdf-input"
							type="file"
							accept=".pdf,application/pdf"
							disabled={props.disabled || isBusy()}
							onChange={handleFileChange}
							class="flex-1"
						/>
						<Button
							type="button"
							pending={isBusy()}
							disabled={props.disabled || !selectedFile()}
							onClick={() => void handleUploadAndParse()}
						>
							<Upload />
							{isBusy() ? "Parsing CV..." : "Parse PDF"}
						</Button>
					</div>
				</div>
				<Show when={selectedFile()} keyed>
					{(file): JSX.Element => (
						<div class="flex items-center gap-2 text-xs text-muted-foreground">
							<FileText class="size-4 shrink-0" />
							<span class="truncate">{file.name}</span>
						</div>
					)}
				</Show>
				<Show when={!selectedFile() && props.hasRawCv}>
					<div class="flex items-center gap-2 text-xs text-muted-foreground">
						<FileText class="size-4 shrink-0" />
						<span>A source CV PDF is already stored on your profile.</span>
					</div>
				</Show>
			</CardContent>
		</Card>
	);
};
