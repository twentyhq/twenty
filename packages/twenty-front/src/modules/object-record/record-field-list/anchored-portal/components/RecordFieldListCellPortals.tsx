import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { RecordFieldListCellHoveredPortalContent } from '@/object-record/record-field-list/anchored-portal/components/RecordFieldListCellHoveredPortalContent';
import { RecordFieldListInputContextProvider } from '@/object-record/record-field-list/anchored-portal/components/RecordFieldListInputContextProvider';
import { recordFieldListCellEditModePositionComponentState } from '@/object-record/record-field-list/states/recordFieldListCellEditModePositionComponentState';
import { recordFieldListHoverPositionComponentState } from '@/object-record/record-field-list/states/recordFieldListHoverPositionComponentState';
import { FieldInput } from '@/object-record/record-field/ui/components/FieldInput';
import { RecordInlineCellAnchoredPortal } from '@/object-record/record-inline-cell/components/RecordInlineCellAnchoredPortal';
import { RecordInlineCellEditMode } from '@/object-record/record-inline-cell/components/RecordInlineCellEditMode';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { isDefined } from 'twenty-shared/utils';

type RecordFieldListCellPortalsProps = {
  objectMetadataItem: EnrichedObjectMetadataItem;
  recordId: string;
  instanceIdPrefix: string;
  fieldMetadataItems: (FieldMetadataItem | undefined)[];
  shouldRemoveFocusOnClose: boolean;
  isReadOnly?: boolean;
};

export const RecordFieldListCellPortals = ({
  objectMetadataItem,
  recordId,
  instanceIdPrefix,
  fieldMetadataItems,
  shouldRemoveFocusOnClose,
  isReadOnly = false,
}: RecordFieldListCellPortalsProps) => {
  const recordFieldListHoverPosition = useAtomComponentStateValue(
    recordFieldListHoverPositionComponentState,
  );
  const recordFieldListCellEditModePosition = useAtomComponentStateValue(
    recordFieldListCellEditModePositionComponentState,
  );

  const hoveredFieldMetadataItem = isDefined(recordFieldListHoverPosition)
    ? fieldMetadataItems.at(recordFieldListHoverPosition)
    : undefined;
  const editedFieldMetadataItem =
    isDefined(recordFieldListCellEditModePosition) && !isReadOnly
      ? fieldMetadataItems.at(recordFieldListCellEditModePosition)
      : undefined;

  return (
    <>
      {isDefined(hoveredFieldMetadataItem) && (
        <RecordInlineCellAnchoredPortal
          fieldMetadataItem={hoveredFieldMetadataItem}
          objectMetadataItem={objectMetadataItem}
          recordId={recordId}
          instanceIdPrefix={instanceIdPrefix}
        >
          <RecordFieldListInputContextProvider
            instanceIdPrefix={instanceIdPrefix}
            shouldRemoveFocusOnClose={shouldRemoveFocusOnClose}
          >
            <RecordFieldListCellHoveredPortalContent
              instanceIdPrefix={instanceIdPrefix}
              isReadOnly={isReadOnly}
            />
          </RecordFieldListInputContextProvider>
        </RecordInlineCellAnchoredPortal>
      )}
      {isDefined(editedFieldMetadataItem) && (
        <RecordInlineCellAnchoredPortal
          fieldMetadataItem={editedFieldMetadataItem}
          objectMetadataItem={objectMetadataItem}
          recordId={recordId}
          instanceIdPrefix={instanceIdPrefix}
        >
          <RecordFieldListInputContextProvider
            instanceIdPrefix={instanceIdPrefix}
            shouldRemoveFocusOnClose={shouldRemoveFocusOnClose}
          >
            <RecordInlineCellEditMode>
              <FieldInput />
            </RecordInlineCellEditMode>
          </RecordFieldListInputContextProvider>
        </RecordInlineCellAnchoredPortal>
      )}
    </>
  );
};
