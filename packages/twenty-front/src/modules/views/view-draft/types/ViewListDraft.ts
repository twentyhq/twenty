export type ViewListDraft = {
  positionByViewId: Record<string, number>;
  deletedViewIds: string[];
  createdViewIds: string[];
  initialViewId: string | undefined;
};
