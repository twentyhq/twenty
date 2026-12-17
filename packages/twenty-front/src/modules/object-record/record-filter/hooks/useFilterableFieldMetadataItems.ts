import { useAtomValue } from 'jotai';
import { availableFieldMetadataItemsForFilterFamilySelector } from '@/object-metadata/states/availableFieldMetadataItemsForFilterFamilySelector';
import { useRecordIndexViewScopeAtom } from '@/object-record/record-index/hooks/useRecordIndexViewScopeAtom';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useMemo } from 'react';
import { isDefined } from 'twenty-shared/utils';

export const useFilterableFieldMetadataItems = (
  objectMetadataItemId: string,
) => {
  const reservedFieldMetadataId = useAtomValue(
    useRecordIndexViewScopeAtom(),
  )?.reservedFieldMetadataId;
  const fields = useAtomFamilySelectorValue(
    availableFieldMetadataItemsForFilterFamilySelector,
    {
      objectMetadataItemId,
    },
  );

  const filterableFieldMetadataItems = useMemo(
    () =>
      isDefined(reservedFieldMetadataId)
        ? fields.filter((field) => field.id !== reservedFieldMetadataId)
        : fields,
    [fields, reservedFieldMetadataId],
  );

  return { filterableFieldMetadataItems };
};
