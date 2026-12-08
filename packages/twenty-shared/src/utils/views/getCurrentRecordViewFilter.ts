import { ViewFilterOperand } from '@/types';
import { isDefined } from '@/utils/validation/isDefined';

export const getCurrentRecordViewFilter = ({
  inverseFieldMetadataId,
  relationTargetFieldMetadataId,
}: {
  inverseFieldMetadataId: string;
  relationTargetFieldMetadataId?: string | null;
}) => ({
  fieldMetadataId: inverseFieldMetadataId,
  operand: ViewFilterOperand.IS,
  value: JSON.stringify({
    selectedRecordIds: [],
    isCurrentRecordSelected: true,
  }),
  ...(isDefined(relationTargetFieldMetadataId) && {
    relationTargetFieldMetadataId,
  }),
});
