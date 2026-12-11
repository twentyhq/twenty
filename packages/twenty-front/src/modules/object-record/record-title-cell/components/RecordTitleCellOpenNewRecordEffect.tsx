import { useStore } from 'jotai';
import { useContext, useEffect } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { FieldContext } from '@/object-record/record-field/ui/contexts/FieldContext';
import { useRecordTitleCell } from '@/object-record/record-title-cell/hooks/useRecordTitleCell';
import { newRecordTitleCellToOpenState } from '@/object-record/record-title-cell/states/newRecordTitleCellToOpenState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const RecordTitleCellOpenNewRecordEffect = () => {
  const { recordId, fieldDefinition } = useContext(FieldContext);
  const newRecordTitleCellToOpen = useAtomStateValue(
    newRecordTitleCellToOpenState,
  );
  const { openRecordTitleCell } = useRecordTitleCell();
  const store = useStore();

  const isNewRecordTitleCell =
    newRecordTitleCellToOpen?.recordId === recordId &&
    newRecordTitleCellToOpen.fieldName === fieldDefinition.metadata.fieldName;

  useEffect(() => {
    if (
      !isNewRecordTitleCell ||
      !isDefined(store.get(newRecordTitleCellToOpenState.atom))
    ) {
      return;
    }

    store.set(newRecordTitleCellToOpenState.atom, null);

    openRecordTitleCell({
      recordId,
      fieldMetadataItemId: fieldDefinition.fieldMetadataId,
    });
  }, [
    isNewRecordTitleCell,
    fieldDefinition.fieldMetadataId,
    openRecordTitleCell,
    recordId,
    store,
  ]);

  return null;
};
