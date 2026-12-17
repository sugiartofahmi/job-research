import {
	columnVisibilityFeature,
	rowPaginationFeature,
	rowSortingFeature,
	tableFeatures,
} from "@app/solid/table";

export type TColumnMeta = {
	class?: string;
	headerClass?: string;
	label?: string;
};

export const TABLE_FEATURES = tableFeatures({
	rowSortingFeature,
	rowPaginationFeature,
	columnVisibilityFeature,
	columnMeta: {} as TColumnMeta,
});

export type TTableFeatures = typeof TABLE_FEATURES;
