import { StandardObjectNameSingular } from 'twenty-shared/types';

import { ObjectOptionsDropdown } from '@/object-record/object-options-dropdown/components/ObjectOptionsDropdown';
import { RecordIndexViewBarEffect } from '@/object-record/record-index/components/RecordIndexViewBarEffect';
import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { useHasCurrentViewNonReadableFields } from '@/object-record/record-index/hooks/useHasCurrentViewNonReadableFields';
import { recordIndexViewTypeState } from '@/object-record/record-index/states/recordIndexViewTypeState';
import { SpreadsheetImportProvider } from '@/spreadsheet-import/provider/components/SpreadsheetImportProvider';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { ViewBar } from '@/views/components/ViewBar';
import { ViewType } from '@/views/types/ViewType';

export const RecordIndexViewBar = () => {
  const recordIndexViewType = useAtomComponentStateValue(
    recordIndexViewTypeState,
  );

  const { objectNamePlural, recordIndexId, objectMetadataItem } =
    useRecordIndexContextOrThrow();

  const { hasCurrentViewNonReadableFields } =
    useHasCurrentViewNonReadableFields(objectMetadataItem);

  const shouldShowViewControls =
    objectMetadataItem.nameSingular !== StandardObjectNameSingular.InboxThread;

  return (
    <SpreadsheetImportProvider>
      <ViewBar
        isReadOnly={hasCurrentViewNonReadableFields}
        shouldShowViewControls={shouldShowViewControls}
        viewBarId={recordIndexId}
        optionsDropdownButton={
          <ObjectOptionsDropdown
            recordIndexId={recordIndexId}
            objectMetadataItem={objectMetadataItem}
            viewType={recordIndexViewType ?? ViewType.TABLE}
          />
        }
      />
      <RecordIndexViewBarEffect
        objectNamePlural={objectNamePlural}
        viewBarId={recordIndexId}
      />
    </SpreadsheetImportProvider>
  );
};
