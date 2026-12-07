import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { Fragment, useRef } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { type DropdownDismissEvent } from 'twenty-ui/components/navigation';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { FieldsConfigurationEmptyGroupDropZone } from '@/page-layout/widgets/fields/components/FieldsConfigurationEmptyGroupDropZone';
import { FieldsConfigurationFieldEditor } from '@/page-layout/widgets/fields/components/FieldsConfigurationFieldEditor';
import { FieldsConfigurationGroupDropdown } from '@/page-layout/widgets/fields/components/FieldsConfigurationGroupDropdown';
import { FieldsConfigurationGroupRenameInput } from '@/page-layout/widgets/fields/components/FieldsConfigurationGroupRenameInput';
import { FIELDS_CONFIGURATION_FIELD_DND_TYPE } from '@/page-layout/widgets/fields/constants/FieldsConfigurationFieldDndType';
import { type FieldsConfigurationFieldDragData } from '@/page-layout/widgets/fields/types/FieldsConfigurationFieldDragData';
import { type FieldsWidgetGroup } from '@/page-layout/widgets/fields/types/FieldsWidgetGroup';
import { getFieldsConfigurationGroupRenameDropdownId } from '@/page-layout/widgets/fields/utils/getFieldsConfigurationGroupRenameDropdownId';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { useCloseDropdown } from '@/ui/layout/dropdown/hooks/useCloseDropdown';
import { useOpenDropdown } from '@/ui/layout/dropdown/hooks/useOpenDropdown';
import { DragDropItemDropTarget } from '@/ui/utilities/drag-and-drop/components/DragDropItemDropTarget';
import { DragDropItemSortableCell } from '@/ui/utilities/drag-and-drop/components/DragDropItemSortableCell';
import { DragDropItemSortableHandle } from '@/ui/utilities/drag-and-drop/components/DragDropItemSortableHandle';

import { FieldsConfigurationGroupDraggableHeader } from '@/page-layout/widgets/fields/components/FieldsConfigurationGroupDraggableHeader';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledFieldsDroppable = styled.div`
  display: flex;
  flex-direction: column;
`;

const StyledGroupContainer = styled.div<{ isDragging: boolean }>`
  background: ${({ isDragging }) =>
    isDragging ? themeCssVariables.background.primary : 'transparent'};
  border: 1px solid
    ${({ isDragging }) =>
      isDragging ? themeCssVariables.accent.accent9 : 'transparent'};
  border-radius: ${themeCssVariables.border.radius.md};
  display: flex;
  flex-direction: column;
  width: 100%;
`;

const StyledGroupHeaderRow = styled.div`
  align-items: center;
  display: flex;
  position: relative;
  width: 100%;
`;

const StyledGroupHeaderContent = styled.div`
  flex: 1;
  min-width: 0;
`;

const StyledDropdownContainer = styled.div`
  position: absolute;
  right: ${themeCssVariables.spacing[1]};
  top: 50%;
  transform: translateY(-50%);
  z-index: 1;
`;

type FieldsConfigurationGroupEditorProps = {
  group: FieldsWidgetGroup;
  objectMetadataItem: EnrichedObjectMetadataItem;
  isDragging: boolean;
  onAddGroup?: () => void;
  onToggleFieldVisibility: (fieldMetadataId: string) => void;
  onOpenFieldVisibility: (fieldMetadataItem: FieldMetadataItem) => void;
  onRenameGroup: (params: { groupId: string; newName: string }) => void;
  onDeleteGroup: (params: { groupId: string }) => void;
  canCollapseGroupByDefault: boolean;
  onToggleGroupCollapsedByDefault: (params: {
    groupId: string;
    isCollapsedByDefault: boolean;
  }) => void;
  renamingGroupValue: string;
  onRenamingGroupValueChange: (value: string) => void;
  onStartRename: (params: { groupId: string; groupName: string }) => void;
};

export const FieldsConfigurationGroupEditor = ({
  group,
  isDragging,
  onAddGroup,
  onToggleFieldVisibility,
  onOpenFieldVisibility,
  onRenameGroup,
  onDeleteGroup,
  canCollapseGroupByDefault,
  onToggleGroupCollapsedByDefault,
  renamingGroupValue,
  onRenamingGroupValueChange,
  onStartRename,
}: FieldsConfigurationGroupEditorProps) => {
  const { t } = useLingui();

  const renameDropdownId = getFieldsConfigurationGroupRenameDropdownId(
    group.id,
  );

  const groupHeaderRef = useRef<HTMLDivElement>(null);

  const { openDropdown } = useOpenDropdown();
  const { closeDropdown } = useCloseDropdown();

  const handleStartRename = () => {
    onStartRename({ groupId: group.id, groupName: group.name });
    openDropdown({
      dropdownComponentInstanceIdFromProps: renameDropdownId,
    });
  };

  const handleRenameInteractOutside = (event: DropdownDismissEvent) => {
    const isGroupHeaderPress =
      groupHeaderRef.current?.contains(event.target) ?? false;

    if (isGroupHeaderPress) {
      event.preventDefault();
    }
  };

  const sortedFields = [...group.fields].sort(
    (a, b) => a.position - b.position,
  );

  return (
    <StyledGroupContainer isDragging={isDragging}>
      <StyledGroupHeaderRow>
        <StyledGroupHeaderContent ref={groupHeaderRef}>
          <DragDropItemSortableHandle fill>
            <FieldsConfigurationGroupDraggableHeader text={group.name} />
          </DragDropItemSortableHandle>
        </StyledGroupHeaderContent>
        <DropdownRoot
          dropdownId={renameDropdownId}
          type="panel"
          onInteractOutside={handleRenameInteractOutside}
        >
          <DropdownContent
            anchor={groupHeaderRef}
            alignOffset={32}
            width={GenericDropdownContentWidth.Large}
            aria-label={t`Rename group`}
          >
            <FieldsConfigurationGroupRenameInput
              renameValue={renamingGroupValue}
              onRenameValueChange={onRenamingGroupValueChange}
              onSave={(newName) =>
                onRenameGroup({ groupId: group.id, newName })
              }
              onClose={() => closeDropdown(renameDropdownId)}
            />
          </DropdownContent>
        </DropdownRoot>
        <StyledDropdownContainer>
          <FieldsConfigurationGroupDropdown
            groupId={group.id}
            canCollapseByDefault={canCollapseGroupByDefault}
            isCollapsedByDefault={group.isCollapsedByDefault}
            onToggleCollapsedByDefault={() =>
              onToggleGroupCollapsedByDefault({
                groupId: group.id,
                isCollapsedByDefault: !group.isCollapsedByDefault,
              })
            }
            onStartRename={handleStartRename}
            onDelete={() => onDeleteGroup({ groupId: group.id })}
            onAddGroup={onAddGroup}
          />
        </StyledDropdownContainer>
      </StyledGroupHeaderRow>

      <StyledFieldsDroppable>
        {sortedFields.length === 0 ? (
          <FieldsConfigurationEmptyGroupDropZone groupId={group.id}>
            {t`Drop fields here`}
          </FieldsConfigurationEmptyGroupDropZone>
        ) : (
          <>
            {sortedFields.map((field, fieldIndex) => {
              const fieldDragData: FieldsConfigurationFieldDragData = {
                type: 'field',
                groupId: group.id,
                index: fieldIndex,
              };

              return (
                <Fragment key={field.fieldMetadataItem.id}>
                  <DragDropItemDropTarget
                    index={fieldIndex}
                    droppableId={group.id}
                    orientation="horizontal"
                    compact
                  />
                  <DragDropItemSortableCell
                    id={field.fieldMetadataItem.id}
                    index={fieldIndex}
                    group={group.id}
                    data={fieldDragData}
                    type={FIELDS_CONFIGURATION_FIELD_DND_TYPE}
                    accept={FIELDS_CONFIGURATION_FIELD_DND_TYPE}
                    hasTransition={false}
                    highlightWhileDragging
                    orientation="horizontal"
                  >
                    <FieldsConfigurationFieldEditor
                      field={{
                        fieldMetadataId: field.fieldMetadataItem.id,
                        position: field.position,
                        isVisible: field.isVisible,
                      }}
                      fieldMetadata={field.fieldMetadataItem}
                      hasConditionalAvailability={isDefined(
                        field.conditionalAvailability,
                      )}
                      onToggleVisibility={() => {
                        onToggleFieldVisibility(field.fieldMetadataItem.id);
                      }}
                      onOpenVisibility={() => {
                        onOpenFieldVisibility(field.fieldMetadataItem);
                      }}
                    />
                  </DragDropItemSortableCell>
                </Fragment>
              );
            })}
            <DragDropItemDropTarget
              index={sortedFields.length}
              droppableId={group.id}
              orientation="horizontal"
              compact
            />
          </>
        )}
      </StyledFieldsDroppable>
    </StyledGroupContainer>
  );
};
