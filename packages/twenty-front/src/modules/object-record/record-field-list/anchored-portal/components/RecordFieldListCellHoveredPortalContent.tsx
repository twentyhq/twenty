import { recordFieldListCellEditModePositionComponentState } from '@/object-record/record-field-list/states/recordFieldListCellEditModePositionComponentState';
import { recordFieldListHoverPositionComponentState } from '@/object-record/record-field-list/states/recordFieldListHoverPositionComponentState';
import { FieldDisplay } from '@/object-record/record-field/ui/components/FieldDisplay';
import { FieldInput } from '@/object-record/record-field/ui/components/FieldInput';
import { FieldContext } from '@/object-record/record-field/ui/contexts/FieldContext';
import { useOpenFieldInputEditMode } from '@/object-record/record-field/ui/hooks/useOpenFieldInputEditMode';
import { useRecordInlineCellContext } from '@/object-record/record-inline-cell/components/RecordInlineCellContext';
import { RecordInlineCellDisplayMode } from '@/object-record/record-inline-cell/components/RecordInlineCellDisplayMode';
import { RecordInlineCellHoveredPortalContent } from '@/object-record/record-inline-cell/components/RecordInlineCellHoveredPortalContent';
import { useInlineCell } from '@/object-record/record-inline-cell/hooks/useInlineCell';
import { getRecordFieldInputInstanceId } from '@/object-record/utils/getRecordFieldInputId';
import { useAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentState';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { useContext } from 'react';

type RecordFieldListCellHoveredPortalContentProps = {
  instanceIdPrefix: string;
  isReadOnly: boolean;
};

export const RecordFieldListCellHoveredPortalContent = ({
  instanceIdPrefix,
  isReadOnly,
}: RecordFieldListCellHoveredPortalContentProps) => {
  const { editModeContentOnly, isCentered } = useRecordInlineCellContext();

  const fieldContext = useContext(FieldContext);
  const { recordId, fieldDefinition } = fieldContext;
  const isRecordFieldReadOnly =
    fieldContext.isRecordFieldReadOnly || isReadOnly;
  const { openInlineCell } = useInlineCell(
    getRecordFieldInputInstanceId({
      recordId,
      fieldName: fieldDefinition.metadata.fieldName,
      prefix: instanceIdPrefix,
    }),
  );

  const shouldContainerBeClickable =
    !isRecordFieldReadOnly && !editModeContentOnly;

  const [recordFieldListHoverPosition, setRecordFieldListHoverPosition] =
    useAtomComponentState(recordFieldListHoverPositionComponentState);

  const setRecordFieldListCellEditModePosition = useSetAtomComponentState(
    recordFieldListCellEditModePositionComponentState,
  );
  const { openFieldInput } = useOpenFieldInputEditMode();

  const handleClick = () => {
    if (shouldContainerBeClickable) {
      openInlineCell();
      setRecordFieldListCellEditModePosition(recordFieldListHoverPosition);

      openFieldInput({
        fieldDefinition,
        recordId,
        prefix: instanceIdPrefix,
        onFileUploadClose: () => setRecordFieldListCellEditModePosition(null),
      });
    }
  };

  const handleMouseLeave = () => {
    setRecordFieldListHoverPosition(null);
  };

  return (
    <RecordInlineCellHoveredPortalContent
      readonly={isRecordFieldReadOnly}
      isCentered={isCentered}
      onMouseLeave={handleMouseLeave}
    >
      <RecordInlineCellDisplayMode isHovered={true} onClick={handleClick}>
        {editModeContentOnly ? <FieldInput /> : <FieldDisplay />}
      </RecordInlineCellDisplayMode>
    </RecordInlineCellHoveredPortalContent>
  );
};
