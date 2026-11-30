import { getLinkToShowPage } from '@/object-metadata/utils/getLinkToShowPage';
import { RecordChip } from '@/object-record/components/RecordChip';
import { visibleRecordFieldsComponentSelector } from '@/object-record/record-field/states/visibleRecordFieldsComponentSelector';
import { CoreRecordReferenceFieldsContext } from '@/object-record/record-field/ui/contexts/CoreRecordReferenceFieldsContext';
import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { recordIndexIsCompactComponentState } from '@/object-record/record-index/states/recordIndexIsCompactComponentState';
import { recordIndexListPinnedFieldMetadataIdComponentState } from '@/object-record/record-index/states/recordIndexListPinnedFieldMetadataIdComponentState';
import { useOpenRecordFromIndexView } from '@/object-record/record-index/hooks/useOpenRecordFromIndexView';
import { RecordListRowField } from '@/object-record/record-list/components/RecordListRowField';
import { RECORD_LIST_ROW_FIELD_MAX_WIDTH } from '@/object-record/record-list/constants/RecordListRowFieldMaxWidth';
import { RECORD_LIST_ROW_LABEL_IDENTIFIER_WIDTH } from '@/object-record/record-list/constants/RecordListRowLabelIdentifierWidth';
import { RECORD_LIST_ROW_OVERFLOW_CHIP_SLOT_WIDTH } from '@/object-record/record-list/constants/RecordListRowOverflowChipSlotWidth';
import { recordListRowWidthComponentState } from '@/object-record/record-list/states/recordListRowWidthComponentState';
import { computeRecordListDisplayedFields } from '@/object-record/record-list/utils/computeRecordListDisplayedFields';
import { getRecordListRowPinnedFieldDefinition } from '@/object-record/record-list/utils/getRecordListRowPinnedFieldDefinition';
import { isRecordListRowFieldDisplayedAsText } from '@/object-record/record-list/utils/isRecordListRowFieldDisplayedAsText';
import { isRecordListRowFieldValueEmpty } from '@/object-record/record-list/utils/isRecordListRowFieldValueEmpty';
import { useOpenRecordContextMenu } from '@/object-record/record-selection/hooks/useOpenRecordContextMenu';
import { useResetRecordSelection } from '@/object-record/record-selection/hooks/useResetRecordSelection';
import { useToggleRecordSelection } from '@/object-record/record-selection/hooks/useToggleRecordSelection';
import { isRecordSelectedComponentFamilyState } from '@/object-record/record-selection/states/isRecordSelectedComponentFamilyState';
import { recordStoreFamilyState } from '@/object-record/record-store/states/recordStoreFamilyState';
import { LinkChip } from '@/ui/navigation/link/components/LinkChip/LinkChip';
import { useAtomComponentFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentFamilyStateValue';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { styled } from '@linaria/react';
import { plural } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { Fragment, type MouseEvent, type Ref, useContext } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { Chip } from 'twenty-ui/primitives/data-display';
import { themeCssVariables } from 'twenty-ui/theme';
import { useLingui } from '@lingui/react/macro';

const StyledRowContainer = styled.div<{ $isCompact: boolean }>`
  cursor: pointer;
  padding-bottom: ${({ $isCompact }) => ($isCompact ? '2px' : '0')};

  &:hover > div {
    background: ${themeCssVariables.background.transparent.lighter};
  }

  &:active > div,
  &[data-selected='true'] > div {
    background: ${themeCssVariables.accent.quaternary};
  }
`;

const StyledRow = styled.div`
  align-items: center;
  border-radius: ${themeCssVariables.border.radius.sm};
  display: flex;
  gap: ${themeCssVariables.spacing[3]};
  height: 32px;
  justify-content: space-between;
  padding: 0 6px;
`;

const StyledRecordChipContainer = styled.div`
  display: flex;
  flex: 1 1 ${RECORD_LIST_ROW_LABEL_IDENTIFIER_WIDTH}px;
  min-width: 0;
  overflow: hidden;
`;

const StyledFieldsContainer = styled.div`
  align-items: center;
  display: flex;
  flex-shrink: 0;
  gap: ${themeCssVariables.spacing[3]};
  justify-content: flex-end;
  overflow: hidden;
`;

const StyledOverflowChipContainer = styled.div`
  display: flex;
  flex-shrink: 0;
  justify-content: flex-end;
  width: ${RECORD_LIST_ROW_OVERFLOW_CHIP_SLOT_WIDTH}px;
`;

const StyledTwoLineRow = styled.div`
  align-items: center;
  border-bottom: 1px solid ${themeCssVariables.border.color.light};
  box-sizing: border-box;
  display: flex;
  gap: ${themeCssVariables.spacing[3]};
  height: 65px;
  padding: 0 6px;
`;

const StyledTwoLineColumn = styled.div<{ $isPinnedField?: boolean }>`
  align-items: ${({ $isPinnedField }) =>
    $isPinnedField ? 'flex-end' : 'stretch'};
  display: flex;
  flex: ${({ $isPinnedField }) => ($isPinnedField ? '0 0 auto' : '1 1 0')};
  flex-direction: column;
  gap: ${themeCssVariables.spacing[1]};
  min-width: 0;
`;

const StyledLine = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[1]};
  height: ${themeCssVariables.spacing[5]};
  min-width: 0;
  overflow: hidden;
`;

const StyledFieldSeparator = styled.span`
  color: ${themeCssVariables.font.color.light};
  flex-shrink: 0;
`;

const StyledSecondLineOverflowChipContainer = styled.div`
  display: flex;
  flex-shrink: 0;
  margin-left: ${themeCssVariables.spacing[1]};
`;

type RecordListRowProps = {
  recordId: string;
  rowRef?: Ref<HTMLDivElement>;
};

export const RecordListRow = ({ recordId, rowRef }: RecordListRowProps) => {
  const { t } = useLingui();
  const { objectNameSingular } = useRecordIndexContextOrThrow();
  const {
    labelIdentifierFieldMetadataItem,
    fieldDefinitionByFieldMetadataItemId,
  } = useRecordIndexContextOrThrow();

  const recordStore = useAtomFamilyStateValue(recordStoreFamilyState, recordId);

  const coreRecordReferenceFields = useContext(
    CoreRecordReferenceFieldsContext,
  );

  const visibleRecordFields = useAtomComponentSelectorValue(
    visibleRecordFieldsComponentSelector,
  );

  const recordListRowWidth = useAtomComponentStateValue(
    recordListRowWidthComponentState,
  );

  const recordIndexListPinnedFieldMetadataId = useAtomComponentStateValue(
    recordIndexListPinnedFieldMetadataIdComponentState,
  );

  const recordIndexIsCompact = useAtomComponentStateValue(
    recordIndexIsCompactComponentState,
  );

  const { openRecordFromIndexView } = useOpenRecordFromIndexView();

  const isRecordSelected = useAtomComponentFamilyStateValue(
    isRecordSelectedComponentFamilyState,
    recordId,
  );
  const { toggleRecordSelection } = useToggleRecordSelection();
  const { resetRecordSelection } = useResetRecordSelection();
  const { openRecordContextMenu } = useOpenRecordContextMenu();

  if (!isDefined(recordStore)) {
    return null;
  }

  const listPinnedFieldDefinition = getRecordListRowPinnedFieldDefinition(
    isDefined(recordIndexListPinnedFieldMetadataId)
      ? fieldDefinitionByFieldMetadataItemId[
          recordIndexListPinnedFieldMetadataId
        ]
      : undefined,
  );

  const isListPinnedFieldDisplayedAtRowEnd =
    isDefined(listPinnedFieldDefinition) &&
    !isRecordListRowFieldValueEmpty({
      fieldDefinition: listPinnedFieldDefinition,
      record: recordStore,
      coreRecordReferenceFields,
    });

  const fieldMetadataItemIdDisplayedAsRowTitle =
    labelIdentifierFieldMetadataItem?.id;
  const fieldMetadataItemIdDisplayedAsRowPinnedField =
    listPinnedFieldDefinition?.fieldMetadataId;

  const fieldMetadataItemIdsAlreadyDisplayedInRow = [
    fieldMetadataItemIdDisplayedAsRowTitle,
    fieldMetadataItemIdDisplayedAsRowPinnedField,
  ].filter(isDefined);

  const visibleRecordFieldsNotAlreadyDisplayedInRow =
    visibleRecordFields.filter(
      (recordField) =>
        !fieldMetadataItemIdsAlreadyDisplayedInRow.includes(
          recordField.fieldMetadataItemId,
        ),
    );

  const nonEmptyRecordFields =
    visibleRecordFieldsNotAlreadyDisplayedInRow.flatMap((recordField) => {
      const fieldDefinition =
        fieldDefinitionByFieldMetadataItemId[recordField.fieldMetadataItemId];

      if (!isDefined(fieldDefinition)) {
        return [];
      }

      if (
        isRecordListRowFieldValueEmpty({
          fieldDefinition,
          record: recordStore,
          coreRecordReferenceFields,
        })
      ) {
        return [];
      }

      return [{ recordField, fieldDefinition }];
    });

  const displayedFieldsLayout = computeRecordListDisplayedFields({
    rowWidth: recordListRowWidth,
    populatedFieldCount: nonEmptyRecordFields.length,
    hasPinnedField: isListPinnedFieldDisplayedAtRowEnd,
    isCompact: recordIndexIsCompact,
  });

  const displayedRecordFields = nonEmptyRecordFields.slice(
    0,
    displayedFieldsLayout.displayedFieldCount,
  );

  const hiddenFieldCount =
    nonEmptyRecordFields.length - displayedRecordFields.length;

  const openRecord = () => {
    resetRecordSelection();
    openRecordFromIndexView({ recordId });
  };

  const handleClickCapture = (event: MouseEvent<HTMLDivElement>) => {
    if (!event.metaKey && !event.ctrlKey && !event.shiftKey) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    toggleRecordSelection({ recordId, shouldSelectRange: event.shiftKey });
  };

  const linkToRecord = getLinkToShowPage(objectNameSingular, recordStore);

  const overflowChipLabel = `+${hiddenFieldCount}`;
  const overflowChipTooltipLabel = plural(hiddenFieldCount, {
    one: '# more populated field available',
    other: '# more populated fields available',
  });

  const hasSecondLine =
    displayedRecordFields.length > 0 || hiddenFieldCount > 0;

  const recordChip = (
    <RecordChip
      objectNameSingular={objectNameSingular}
      record={recordStore}
      to={linkToRecord}
      variant="ghost"
      isBold
      onClick={openRecord}
      triggerEvent={'CLICK'}
    />
  );

  const overflowChip = isNonEmptyString(linkToRecord) ? (
    <LinkChip
      to={linkToRecord}
      onClick={openRecord}
      triggerEvent="CLICK"
      tooltipContent={overflowChipTooltipLabel}
      tooltipPlace={'top'}
      alwaysShowTooltip
      variant="soft"
    >
      {overflowChipLabel}
    </LinkChip>
  ) : (
    <Chip
      tooltipContent={overflowChipTooltipLabel}
      tooltipPlace={'top'}
      alwaysShowTooltip
      variant="soft"
    >
      {overflowChipLabel}
    </Chip>
  );

  const pinnedField = isListPinnedFieldDisplayedAtRowEnd && (
    <RecordListRowField
      recordId={recordId}
      fieldMetadataItemId={listPinnedFieldDefinition.fieldMetadataId}
      fieldDefinition={listPinnedFieldDefinition}
      maxWidth={RECORD_LIST_ROW_FIELD_MAX_WIDTH}
    />
  );

  return (
    <StyledRowContainer
      ref={rowRef}
      role="button"
      tabIndex={0}
      aria-label={t`Open record`}
      data-selected={isRecordSelected}
      $isCompact={recordIndexIsCompact}
      onClickCapture={handleClickCapture}
      onMouseDown={(event) => {
        // Shift+click selects a range of records, not the text in between
        if (event.shiftKey) {
          event.preventDefault();
        }
      }}
      onClick={openRecord}
      onContextMenu={(event) => openRecordContextMenu({ event, recordId })}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) {
          return;
        }

        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          openRecord();
        }
      }}
    >
      {recordIndexIsCompact ? (
        <StyledRow>
          <StyledRecordChipContainer>{recordChip}</StyledRecordChipContainer>
          <StyledFieldsContainer>
            {displayedRecordFields.map(({ recordField, fieldDefinition }) => (
              <RecordListRowField
                key={recordField.id}
                recordId={recordId}
                fieldMetadataItemId={recordField.fieldMetadataItemId}
                fieldDefinition={fieldDefinition}
                maxWidth={displayedFieldsLayout.displayedFieldMaxWidth}
              />
            ))}
            {hiddenFieldCount > 0 && (
              <StyledOverflowChipContainer>
                {overflowChip}
              </StyledOverflowChipContainer>
            )}
            {pinnedField}
          </StyledFieldsContainer>
        </StyledRow>
      ) : (
        <StyledTwoLineRow>
          <StyledTwoLineColumn>
            <StyledLine>{recordChip}</StyledLine>
            {hasSecondLine && (
              <StyledLine>
                {displayedRecordFields.map(
                  ({ recordField, fieldDefinition }, index) => (
                    <Fragment key={recordField.id}>
                      {index > 0 && (
                        <StyledFieldSeparator aria-hidden>
                          {isRecordListRowFieldDisplayedAsText(
                            displayedRecordFields[index - 1].fieldDefinition,
                          ) &&
                            isRecordListRowFieldDisplayedAsText(
                              fieldDefinition,
                            ) &&
                            '·'}
                        </StyledFieldSeparator>
                      )}
                      <RecordListRowField
                        recordId={recordId}
                        fieldMetadataItemId={recordField.fieldMetadataItemId}
                        fieldDefinition={fieldDefinition}
                        maxWidth={displayedFieldsLayout.displayedFieldMaxWidth}
                      />
                    </Fragment>
                  ),
                )}
                {hiddenFieldCount > 0 && (
                  <StyledSecondLineOverflowChipContainer>
                    {overflowChip}
                  </StyledSecondLineOverflowChipContainer>
                )}
              </StyledLine>
            )}
          </StyledTwoLineColumn>
          {isListPinnedFieldDisplayedAtRowEnd && (
            <StyledTwoLineColumn $isPinnedField>
              <StyledLine>{pinnedField}</StyledLine>
              {hasSecondLine && <StyledLine />}
            </StyledTwoLineColumn>
          )}
        </StyledTwoLineRow>
      )}
    </StyledRowContainer>
  );
};
