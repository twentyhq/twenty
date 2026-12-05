import { type ViewCardColumn } from 'src/front-components/types/view-card-column.type';
import { type ViewCardRecord } from 'src/front-components/types/view-card-record.type';

export type ViewCardData = {
  viewId: string;
  viewName: string;
  objectNameSingular: string;
  objectNamePlural: string;
  objectLabelPlural: string;
  columns: ViewCardColumn[];
  records: ViewCardRecord[];
  totalCount: number;
};
