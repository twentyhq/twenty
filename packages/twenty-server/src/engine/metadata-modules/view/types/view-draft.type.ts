import {
  type ViewFilterGroupLogicalOperator,
  type ViewFilterOperand,
  type ViewPresetFilter,
} from 'twenty-shared/types';

import { type ViewFilterValue } from 'src/engine/metadata-modules/view-filter/types/view-filter-value.type';
import { type ViewSortDTO } from 'src/engine/metadata-modules/view-sort/dtos/view-sort.dto';

// What resolving a view into a query reads, from a saved view or from a ViewDraftInput
export type ViewDraft = {
  viewFilters?:
    | {
        id?: string;
        fieldMetadataId: string;
        operand: ViewFilterOperand;
        value: ViewFilterValue;
        viewFilterGroupId?: string | null;
        subFieldName?: string | null;
        relationTargetFieldMetadataId?: string | null;
      }[]
    | null;
  viewFilterGroups?:
    | {
        id: string;
        parentViewFilterGroupId?: string | null;
        logicalOperator?: ViewFilterGroupLogicalOperator | null;
      }[]
    | null;
  viewSorts?:
    | Pick<
        ViewSortDTO,
        | 'fieldMetadataId'
        | 'direction'
        | 'subFieldName'
        | 'relationTargetFieldMetadataId'
      >[]
    | null;
  presetFilter?: ViewPresetFilter | null;
};
