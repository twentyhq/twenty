import { getLinkToShowPage } from '@/object-metadata/utils/getLinkToShowPage';
import { RecordChip } from '@/object-record/components/RecordChip';
import { visibleRecordFieldsComponentSelector } from '@/object-record/record-field/states/visibleRecordFieldsComponentSelector';
import { CoreRecordReferenceFieldsContext } from '@/object-record/record-field/ui/contexts/CoreRecordReferenceFieldsContext';
import { isFieldDate } from '@/object-record/record-field/ui/types/guards/isFieldDate';
import { isFieldDateTime } from '@/object-record/record-field/ui/types/guards/isFieldDateTime';
import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { recordIndexIsCompactComponentState } from '@/object-record/record-index/states/recordIndexIsCompactComponentState';
import { recordIndexListPinnedFieldMetadataIdComponentState } from '@/object-record/record-index/states/recordIndexListPinnedFieldMetadataIdComponentState';
import { useOpenRecordFromIndexView } from '@/object-record/record-index/hooks/useOpenRecordFromIndexView';
import { RecordListRowAvatar } from '@/object-record/record-list/components/RecordListRowAvatar';
import { RecordListRowField } from '@/object-record/record-list/components/RecordListRowField';
import { RecordListRowPinnedCommands } from '@/object-record/record-list/components/RecordListRowPinnedCommands';
import { RecordListRowSecondLineFields } from '@/object-record/record-list/components/RecordListRowSecondLineFields';
import { RECORD_LIST_ROW_FIELD_MAX_WIDTH } from '@/object-record/record-list/constants/RecordListRowFieldMaxWidth';
import { RECORD_LIST_ROW_LABEL_IDENTIFIER_WIDTH } from '@/object-record/record-list/constants/RecordListRowLabelIdentifierWidth';
import { RECORD_LIST_ROW_OVERFLOW_CHIP_SLOT_WIDTH } from '@/object-record/record-list/constants/RecordListRowOverflowChipSlotWidth';
import { useTargetHoveredRecordListRowInContextStore } from '@/object-record/record-list/hooks/useTargetHoveredRecordListRowInContextStore';
import { recordListRowWidthComponentState } from '@/object-record/record-list/states/recordListRowWidthComponentState';
import { recordListRowHasPinnedCommandsFamilySelector } from '@/object-record/record-list/states/selectors/recordListRowHasPinnedCommandsFamilySelector';
import { recordListRowIsShownAsReadFamilySelector } from '@/object-record/record-list/states/selectors/recordListRowIsShownAsReadFamilySelector';
import { computeRecordListDisplayedFields } from '@/object-record/record-list/utils/computeRecordListDisplayedFields';
import { getRecordListRowPinnedFieldDefinition } from '@/object-record/record-list/utils/getRecordListRowPinnedFieldDefinition';
import { isRecordListRowFieldValueEmpty } from '@/object-record/record-list/utils/isRecordListRowFieldValueEmpty';
import { useOpenRecordContextMenu } from '@/object-record/record-selection/hooks/useOpenRecordContextMenu';
import { useResetRecordSelection } from '@/object-record/record-selection/hooks/useResetRecordSelection';
import { useToggleRecordSelection } from '@/object-record/record-selection/hooks/useToggleRecordSelection';
import { isRecordSelectedComponentFamilyState } from '@/object-record/record-selection/states/isRecordSelectedComponentFamilyState';
import { recordStoreFamilyState } from '@/object-record/record-store/states/recordStoreFamilyState';
import { LinkChip } from '@/ui/navigation/link/components/LinkChip/LinkChip';
import { NodeDimensionEffect } from '@/ui/utilities/dimensions/components/NodeDimensionEffect';
import { useAtomComponentFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentFamilyStateValue';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { styled } from '@linaria/react';
import { plural } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import {
  type FocusEvent,
  type MouseEvent,
  type Ref,
  useCallback,
  useContext,
  useRef,
  useState,
} from 'react';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { Chip } from 'twenty-ui/primitives/data-display';
import { Checkbox } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';
import { useLingui } from '@lingui/react/macro';

const StyledRowContainer = styled.div<{ $isCompact: boolean }>`
  cursor: pointer;
  padding-bottom: ${({ $isCompact }) =>
    $isCompact ? themeCssVariables.spacing[0.5] : '0'};

  &:hover > div {
    background: ${themeCssVariables.background.transparent.lighter};
  }

  &:active > div,
  &[data-selected='true'] > div {
    background: ${themeCssVariables.accent.quaternary};
  }
`;

const StyledSelectionCheckboxContainer = styled.div`
  display: flex;
  opacity: 0;
  pointer-events: none;
  position: absolute;
`;

const StyledLeadingSlot = styled.div`
  align-items: center;
  display: flex;
  flex-shrink: 0;
  height: calc(${themeCssVariables.icon.size.sm} * 1px);
  justify-content: center;
  min-width: calc(${themeCssVariables.icon.size.sm} * 1px);
  position: relative;

  ${StyledRowContainer}:hover &,
  ${StyledRowContainer}[data-selected='true'] &,
  &:has(:focus-visible) {
    > :not(${StyledSelectionCheckboxContainer}) {
      visibility: hidden;
    }

    > ${StyledSelectionCheckboxContainer} {
      opacity: 1;
      pointer-events: auto;
    }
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

const StyledRecordIdentifierContainer = styled.div`
  align-items: center;
  display: flex;
  flex: 1 1 ${RECORD_LIST_ROW_LABEL_IDENTIFIER_WIDTH}px;
  gap: ${themeCssVariables.spacing[1]};
  min-width: 0;
`;

const StyledRecordChipContainer = styled.div`
  display: flex;
  flex: 1 1 0;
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

  &:has(> .record-list-row-pinned-commands)
    > :not(.record-list-row-pinned-commands) {
    display: none;
  }
`;

const StyledOverflowChipContainer = styled.div`
  display: flex;
  flex-shrink: 0;
  justify-content: flex-end;
  width: ${RECORD_LIST_ROW_OVERFLOW_CHIP_SLOT_WIDTH}px;
`;

const StyledTwoLineRow = styled.div<{ $hasSecondLine: boolean }>`
  align-content: center;
  align-items: center;
  border-bottom: 1px solid ${themeCssVariables.border.color.light};
  box-sizing: content-box;
  color: ${themeCssVariables.font.color.primary};
  column-gap: ${themeCssVariables.spacing[4]};
  display: grid;
  grid-template-columns: ${themeCssVariables.spacing[6]} minmax(0, 1fr);
  grid-template-rows: repeat(
    ${({ $hasSecondLine }) => ($hasSecondLine ? 2 : 1)},
    ${themeCssVariables.spacing[5]}
  );
  height: ${themeCssVariables.spacing[16]};
  padding: 0 ${themeCssVariables.spacing[4]};
  row-gap: ${themeCssVariables.spacing[1]};

  > ${StyledLeadingSlot} {
    grid-column: 1;
    grid-row: 1 / -1;
    height: ${themeCssVariables.spacing[6]};
  }
`;

const StyledTrailingColumn = styled.div<{ $isMuted: boolean }>`
  color: ${({ $isMuted }) => ($isMuted ? themeCssVariables.font.color.tertiary : 'inherit')};
  grid-column: 3;
  grid-row: 1;
  min-width: 0;

  &:empty {
    display: none;
  }

  &:has(> .record-list-row-pinned-commands) {
    grid-row: 1 / -1;

    > :not(.record-list-row-pinned-commands) {
      display: none;
    }
  }
`;

const StyledSecondLine = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[1]};
  grid-column: 2;
  grid-row: 2;
  min-width: 0;
  overflow: hidden;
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
  const { objectNameSingular, objectMetadataItem } =
    useRecordIndexContextOrThrow();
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

  const recordListRowHasPinnedCommands = useAtomFamilySelectorValue(
    recordListRowHasPinnedCommandsFamilySelector,
    { objectMetadataItemId: objectMetadataItem.id },
  );
  const recordListRowIsShownAsRead = useAtomFamilySelectorValue(
    recordListRowIsShownAsReadFamilySelector,
    { objectNameSingular, recordId },
  );
  const [isRowHovered, setIsRowHovered] = useState(false);
  const [isRowFocusedWithKeyboard, setIsRowFocusedWithKeyboard] =
    useState(false);
  const trailingColumnRef = useRef<HTMLDivElement>(null);
  const [trailingColumnWidth, setTrailingColumnWidth] = useState<number>();
  const handleTrailingColumnResize = useCallback(
    ({ width }: { width: number }) => {
      setTrailingColumnWidth(width);
    },
    [],
  );
  const { targetHoveredRecordListRowInContextStore } =
    useTargetHoveredRecordListRowInContextStore();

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

  const shouldShowPinnedCommands = isRowHovered || isRowFocusedWithKeyboard;
  const hasTrailingColumn =
    isListPinnedFieldDisplayedAtRowEnd || shouldShowPinnedCommands;
  const displayedFieldsLayout = computeRecordListDisplayedFields({
    rowWidth: recordListRowWidth,
    populatedFieldCount: nonEmptyRecordFields.length,
    hasPinnedField: isListPinnedFieldDisplayedAtRowEnd,
    trailingColumnWidth: hasTrailingColumn ? trailingColumnWidth : undefined,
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

  const handleRowMouseEnter = () => {
    targetHoveredRecordListRowInContextStore(recordId);
    setIsRowHovered(true);
  };

  const handleRowMouseLeave = () => setIsRowHovered(false);

  const handleRowFocus = (event: FocusEvent<HTMLDivElement>) => {
    if (!event.target.matches(':focus-visible')) {
      return;
    }

    targetHoveredRecordListRowInContextStore(recordId);
    setIsRowFocusedWithKeyboard(true);
  };

  const handleRowBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (event.currentTarget.contains(event.relatedTarget)) {
      return;
    }

    setIsRowFocusedWithKeyboard(false);
  };

  const linkToRecord = getLinkToShowPage(objectNameSingular, recordStore);

  const overflowChipLabel = `+${hiddenFieldCount}`;
  const overflowChipTooltipLabel = plural(hiddenFieldCount, {
    one: '# more populated field available',
    other: '# more populated fields available',
  });

  const hasSecondLine = isNonEmptyArray(nonEmptyRecordFields);
  const avatarSize = recordIndexIsCompact ? 'sm' : 'lg';

  const leadingSlot = (
    <StyledLeadingSlot>
      <RecordListRowAvatar record={recordStore} size={avatarSize} />
      <StyledSelectionCheckboxContainer
        onClick={(event) => event.stopPropagation()}
      >
        <Checkbox
          hoverable
          checked={isRecordSelected}
          aria-label={t`Select row`}
          onClick={(event) =>
            toggleRecordSelection({
              recordId,
              shouldSelectRange: event.shiftKey,
            })
          }
        />
      </StyledSelectionCheckboxContainer>
    </StyledLeadingSlot>
  );

  const recordTitle = (
    <StyledRecordChipContainer>
      <RecordChip
        objectNameSingular={objectNameSingular}
        record={recordStore}
        to={linkToRecord}
        variant="ghost"
        isBold={!recordListRowIsShownAsRead}
        isIconHidden
        onClick={openRecord}
        triggerEvent={'CLICK'}
      />
    </StyledRecordChipContainer>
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

  const pinnedCommands = shouldShowPinnedCommands && (
    <RecordListRowPinnedCommands recordId={recordId} />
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
      onMouseEnter={
        recordListRowHasPinnedCommands ? handleRowMouseEnter : undefined
      }
      onMouseLeave={
        recordListRowHasPinnedCommands ? handleRowMouseLeave : undefined
      }
      onFocus={recordListRowHasPinnedCommands ? handleRowFocus : undefined}
      onBlur={recordListRowHasPinnedCommands ? handleRowBlur : undefined}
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
          <StyledRecordIdentifierContainer>
            {leadingSlot}
            {recordTitle}
          </StyledRecordIdentifierContainer>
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
            {pinnedCommands}
          </StyledFieldsContainer>
        </StyledRow>
      ) : (
        <StyledTwoLineRow $hasSecondLine={hasSecondLine}>
          {leadingSlot}
          {recordTitle}
          {hasSecondLine && (
            <StyledSecondLine>
              <RecordListRowSecondLineFields
                recordId={recordId}
                displayedRecordFields={displayedRecordFields}
              />
              {hiddenFieldCount > 0 && (
                <StyledSecondLineOverflowChipContainer>
                  {overflowChip}
                </StyledSecondLineOverflowChipContainer>
              )}
            </StyledSecondLine>
          )}
          {hasTrailingColumn && (
            <StyledTrailingColumn
              ref={trailingColumnRef}
              $isMuted={
                recordListRowIsShownAsRead &&
                isListPinnedFieldDisplayedAtRowEnd &&
                (isFieldDate(listPinnedFieldDefinition) ||
                  isFieldDateTime(listPinnedFieldDefinition))
              }
            >
              {hasSecondLine && (
                <NodeDimensionEffect
                  elementRef={trailingColumnRef}
                  onDimensionChange={handleTrailingColumnResize}
                />
              )}
              {pinnedField}
              {pinnedCommands}
            </StyledTrailingColumn>
          )}
        </StyledTwoLineRow>
      )}
    </StyledRowContainer>
  );
};
