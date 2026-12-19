import { type ViewFilterGroupLogicalOperator } from '@/views/types/ViewFilterGroupLogicalOperator';

export type ViewFilterGroup = {
  id: string;
  viewId: string;
  parentViewFilterGroupId?: string | null;
  logicalOperator: ViewFilterGroupLogicalOperator;
  positionInViewFilterGroup?: number | null;
  isActive?: boolean;
};
