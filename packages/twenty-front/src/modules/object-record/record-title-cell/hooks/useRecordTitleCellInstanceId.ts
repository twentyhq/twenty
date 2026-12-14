import { type RecordTitleCellContainerType } from '@/object-record/record-title-cell/types/RecordTitleCellContainerType';
import { getRecordFieldInputInstanceId } from '@/object-record/utils/getRecordFieldInputId';
import { usePanePageScopedId } from '@/pane-page/hooks/usePanePageScopedId';

export const useRecordTitleCellInstanceId = ({
  recordId,
  fieldName,
  containerType,
}: {
  recordId: string;
  fieldName?: string;
  containerType: RecordTitleCellContainerType;
}) =>
  usePanePageScopedId(
    getRecordFieldInputInstanceId({
      recordId,
      fieldName,
      prefix: containerType,
    }),
  );
