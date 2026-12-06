export type ShowViewResult = {
  viewName: string;
  objectLabelPlural: string;
  totalCount: number;
  columns: string[];
  records: { id: string; values: Record<string, string> }[];
};
