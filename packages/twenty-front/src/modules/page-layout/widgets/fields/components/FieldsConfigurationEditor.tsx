import { ListItemIconContainer } from '@/ui/navigation/list-item/components/ListItemIconContainer';
import { DragDropProvider } from '@dnd-kit/react';
import { styled } from '@linaria/react';

import { useContextStoreObjectMetadataItemOrThrow } from '@/context-store/hooks/useContextStoreObjectMetadataItemOrThrow';
import { fieldsWidgetGroupsDraftComponentState } from '@/page-layout/states/fieldsWidgetGroupsDraftComponentState';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { fieldsWidgetUngroupedFieldsDraftComponentState } from '@/page-layout/states/fieldsWidgetUngroupedFieldsDraftComponentState';
import { fieldsWidgetVisibilityOpenFieldMetadataIdComponentState } from '@/page-layout/states/fieldsWidgetVisibilityOpenFieldMetadataIdComponentState';
import { useSidePanelSubPageHistory } from '@/side-panel/hooks/useSidePanelSubPageHistory';
import { SidePanelSubPages } from '@/side-panel/types/SidePanelSubPages';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { FieldsConfigurationGroupEditor } from '@/page-layout/widgets/fields/components/FieldsConfigurationGroupEditor';
import { FieldsConfigurationUngroupedEditor } from '@/page-layout/widgets/fields/components/FieldsConfigurationUngroupedEditor';
import { FIELDS_CONFIGURATION_GROUP_DND_TYPE } from '@/page-layout/widgets/fields/constants/FieldsConfigurationGroupDndType';
import { FIELDS_CONFIGURATION_GROUPS_DROPPABLE_ID } from '@/page-layout/widgets/fields/constants/FieldsConfigurationGroupsDroppableId';
import { useCreateFieldsWidgetEditorGroup } from '@/page-layout/widgets/fields/hooks/useCreateFieldsWidgetEditorGroup';
import { useDeleteFieldsWidgetEditorGroup } from '@/page-layout/widgets/fields/hooks/useDeleteFieldsWidgetEditorGroup';
import { useFieldsConfigurationEditorDragAndDrop } from '@/page-layout/widgets/fields/hooks/useFieldsConfigurationEditorDragAndDrop';
import { useFieldsWidgetEditorMode } from '@/page-layout/widgets/fields/hooks/useFieldsWidgetEditorMode';
import { useMoveUngroupedFieldInDraft } from '@/page-layout/widgets/fields/hooks/useMoveUngroupedFieldInDraft';
import { useUpdateFieldVisibilityInDraft } from '@/page-layout/widgets/fields/hooks/useUpdateFieldVisibilityInDraft';
import { useUpdateFieldsWidgetEditorGroup } from '@/page-layout/widgets/fields/hooks/useUpdateFieldsWidgetEditorGroup';
import { type FieldsConfigurationDndData } from '@/page-layout/widgets/fields/types/FieldsConfigurationDndData';
import { type FieldsConfigurationGroupDragData } from '@/page-layout/widgets/fields/types/FieldsConfigurationGroupDragData';
import { filterDraftGroupsForDisplay } from '@/page-layout/widgets/fields/utils/filterDraftGroupsForDisplay';
import { getFieldsConfigurationGroupRenameDropdownId } from '@/page-layout/widgets/fields/utils/getFieldsConfigurationGroupRenameDropdownId';
import { shouldDisplayFieldsWidgetGroupHeaders } from '@/page-layout/widgets/fields/utils/shouldDisplayFieldsWidgetGroupHeaders';
import { useOpenDropdown } from '@/ui/layout/dropdown/hooks/useOpenDropdown';
import { DragDropItemDropTarget } from '@/ui/utilities/drag-and-drop/components/DragDropItemDropTarget';
import { DragDropItemSortableCell } from '@/ui/utilities/drag-and-drop/components/DragDropItemSortableCell';
import { DND_KIT_PROVIDER_PLUGINS_WITHOUT_DROP_ANIMATION } from '@/ui/utilities/drag-and-drop/constants/DndKitProviderPluginsWithoutDropAnimation';
import { DND_KIT_SENSORS } from '@/ui/utilities/drag-and-drop/constants/DndKitSensors';
import { DragDropItemDndContext } from '@/ui/utilities/drag-and-drop/context/DragDropItemDndContext';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useLingui } from '@lingui/react/macro';
import { Fragment, useState } from 'react';
import { flushSync } from 'react-dom';
import { ListItemButton } from 'twenty-ui/components/navigation';
import { useTheme } from 'twenty-ui/theme';
import { IconNewSection } from 'twenty-ui/icon';

const StyledGroupsDroppable = styled.div`
  display: flex;
  flex-direction: column;
  width: 100%;
`;

const StyledAddGroupButtonContainer = styled.div`
  border: 1px solid transparent;
`;

type FieldsConfigurationEditorProps = {
  pageLayoutId: string;
  widgetId: string;
};

export const FieldsConfigurationEditor = ({
  pageLayoutId,
  widgetId,
}: FieldsConfigurationEditorProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const { objectMetadataItem } = useContextStoreObjectMetadataItemOrThrow();

  const { editorMode } = useFieldsWidgetEditorMode({
    pageLayoutId,
    widgetId,
  });

  const fieldsWidgetGroupsDraft = useAtomComponentStateValue(
    fieldsWidgetGroupsDraftComponentState,
    pageLayoutId,
  );

  const draftGroups = fieldsWidgetGroupsDraft[widgetId] ?? [];

  const canCollapseGroupsByDefault = shouldDisplayFieldsWidgetGroupHeaders({
    groups: filterDraftGroupsForDisplay(draftGroups),
    displayMode: 'grouped',
  });

  const fieldsWidgetUngroupedFieldsDraft = useAtomComponentStateValue(
    fieldsWidgetUngroupedFieldsDraftComponentState,
    pageLayoutId,
  );

  const ungroupedFields = fieldsWidgetUngroupedFieldsDraft[widgetId] ?? [];

  const { createGroup } = useCreateFieldsWidgetEditorGroup({
    pageLayoutId,
    widgetId,
  });

  const { draggingGroupId, contextValues, handlers } =
    useFieldsConfigurationEditorDragAndDrop({
      pageLayoutId,
      widgetId,
    });

  const { moveField: moveUngroupedField } = useMoveUngroupedFieldInDraft({
    pageLayoutId,
    widgetId,
  });

  const { updateGroup } = useUpdateFieldsWidgetEditorGroup({
    pageLayoutId,
    widgetId,
  });

  const { deleteGroup } = useDeleteFieldsWidgetEditorGroup({
    pageLayoutId,
    widgetId,
  });

  const { updateFieldVisibility } = useUpdateFieldVisibilityInDraft({
    pageLayoutId,
    widgetId,
  });

  const { openDropdown } = useOpenDropdown();

  const { navigateToSidePanelSubPage } = useSidePanelSubPageHistory();

  const setFieldsWidgetVisibilityOpenFieldMetadataId = useSetAtomComponentState(
    fieldsWidgetVisibilityOpenFieldMetadataIdComponentState,
    pageLayoutId,
  );

  const [renamingGroupValue, setRenamingGroupValue] = useState('');

  const handleStartRename = ({ groupName }: { groupName: string }) => {
    setRenamingGroupValue(groupName);
  };

  const handleRenameGroup = ({
    groupId,
    newName,
  }: {
    groupId: string;
    newName: string;
  }) => {
    updateGroup({ groupId, name: newName });
  };

  const handleToggleGroupCollapsedByDefault = ({
    groupId,
    isCollapsedByDefault,
  }: {
    groupId: string;
    isCollapsedByDefault: boolean;
  }) => {
    updateGroup({ groupId, isCollapsedByDefault });
  };

  const handleDeleteGroup = ({ groupId }: { groupId: string }) => {
    deleteGroup(groupId);
  };

  const handleAddGroup = ({ afterGroupId }: { afterGroupId?: string }) => {
    const newGroupName = t`New Group`;
    const newGroupId = flushSync(() =>
      createGroup({ name: newGroupName, afterGroupId }),
    );

    setRenamingGroupValue(newGroupName);
    openDropdown({
      dropdownComponentInstanceIdFromProps:
        getFieldsConfigurationGroupRenameDropdownId(newGroupId),
    });
  };

  const handleFieldVisibilityChange = ({
    fieldMetadataItem,
    isVisible,
  }: {
    fieldMetadataItem: FieldMetadataItem;
    isVisible: boolean;
  }) => {
    updateFieldVisibility({
      fieldMetadataId: fieldMetadataItem.id,
      isVisible,
      conditionalAvailability: null,
    });
  };

  const handleOpenFieldVisibility = (fieldMetadataItem: FieldMetadataItem) => {
    const fieldLabel = fieldMetadataItem.label;

    updateFieldVisibility({
      fieldMetadataId: fieldMetadataItem.id,
      isVisible: true,
    });

    setFieldsWidgetVisibilityOpenFieldMetadataId(fieldMetadataItem.id);
    navigateToSidePanelSubPage(
      SidePanelSubPages.PageLayoutFieldVisibility,
      t`${fieldLabel} · Visibility`,
    );
  };

  if (editorMode === 'ungrouped') {
    return (
      <FieldsConfigurationUngroupedEditor
        ungroupedFields={ungroupedFields}
        onMoveField={moveUngroupedField}
        onOpenFieldVisibility={handleOpenFieldVisibility}
        onFieldVisibilityChange={handleFieldVisibilityChange}
        onAddGroup={() => handleAddGroup({})}
      />
    );
  }

  const sortedGroups = [...draftGroups].sort((a, b) => a.position - b.position);

  if (sortedGroups.length === 0) {
    return null;
  }

  return (
    <DragDropItemDndContext.Provider value={contextValues}>
      <DragDropProvider<FieldsConfigurationDndData>
        sensors={DND_KIT_SENSORS}
        plugins={DND_KIT_PROVIDER_PLUGINS_WITHOUT_DROP_ANIMATION}
        onDragStart={handlers.onDragStart}
        onDragMove={handlers.onDragMove}
        onDragEnd={handlers.onDragEnd}
      >
        <StyledGroupsDroppable>
          {sortedGroups.map((group, index) => {
            const groupDragData: FieldsConfigurationGroupDragData = {
              type: 'group',
              groupId: group.id,
              index,
            };

            return (
              <Fragment key={group.id}>
                <DragDropItemDropTarget
                  index={index}
                  droppableId={FIELDS_CONFIGURATION_GROUPS_DROPPABLE_ID}
                  orientation="horizontal"
                  compact
                  seamAligned
                />
                <DragDropItemSortableCell
                  id={group.id}
                  index={index}
                  group={FIELDS_CONFIGURATION_GROUPS_DROPPABLE_ID}
                  data={groupDragData}
                  type={FIELDS_CONFIGURATION_GROUP_DND_TYPE}
                  accept={FIELDS_CONFIGURATION_GROUP_DND_TYPE}
                  hasTransition={false}
                  orientation="horizontal"
                >
                  <FieldsConfigurationGroupEditor
                    group={group}
                    objectMetadataItem={objectMetadataItem}
                    isDragging={draggingGroupId === group.id}
                    onAddGroup={() =>
                      handleAddGroup({ afterGroupId: group.id })
                    }
                    onOpenFieldVisibility={handleOpenFieldVisibility}
                    onFieldVisibilityChange={handleFieldVisibilityChange}
                    onRenameGroup={handleRenameGroup}
                    onDeleteGroup={handleDeleteGroup}
                    canCollapseGroupByDefault={canCollapseGroupsByDefault}
                    onToggleGroupCollapsedByDefault={
                      handleToggleGroupCollapsedByDefault
                    }
                    renamingGroupValue={renamingGroupValue}
                    onRenamingGroupValueChange={setRenamingGroupValue}
                    onStartRename={handleStartRename}
                  />
                </DragDropItemSortableCell>
              </Fragment>
            );
          })}

          <DragDropItemDropTarget
            index={sortedGroups.length}
            droppableId={FIELDS_CONFIGURATION_GROUPS_DROPPABLE_ID}
            orientation="horizontal"
            compact
            seamAligned
          />

          <StyledAddGroupButtonContainer>
            <ListItemButton
              startIcon={
                <ListItemIconContainer background="none">
                  <IconNewSection
                    size={theme.icon.size.md}
                    stroke={theme.icon.stroke.sm}
                  />
                </ListItemIconContainer>
              }
              onClick={() => handleAddGroup({})}
            >
              {t`Add a Group`}
            </ListItemButton>
          </StyledAddGroupButtonContainer>
        </StyledGroupsDroppable>
      </DragDropProvider>
    </DragDropItemDndContext.Provider>
  );
};
