import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { useLabelIdentifierFieldMetadataItem } from '@/object-metadata/hooks/useLabelIdentifierFieldMetadataItem';
import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { type FieldsWidgetDisplayMode } from '@/page-layout/widgets/fields/types/FieldsWidgetDisplayMode';
import {
  type FieldsWidgetGroup,
  type FieldsWidgetGroupField,
} from '@/page-layout/widgets/fields/types/FieldsWidgetGroup';
import { useFieldsWidgetFields } from '@/page-layout/widgets/fields/hooks/useFieldsWidgetFields';
import { buildDefaultFieldsWidgetGroups } from '@/page-layout/widgets/fields/utils/buildDefaultFieldsWidgetGroups';
import { filterDraftGroupsForDisplay } from '@/page-layout/widgets/fields/utils/filterDraftGroupsForDisplay';
import { useViewById } from '@/views/hooks/useViewById';
import { useLingui } from '@lingui/react/macro';
import { useMemo } from 'react';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

type UseFieldsWidgetGroupsParams = {
  viewId: string | null;
  objectNameSingular: string;
};

export const useFieldsWidgetGroups = ({
  viewId,
  objectNameSingular,
}: UseFieldsWidgetGroupsParams) => {
  const { view, isViewLoading } = useViewById(viewId);
  const { objectMetadataItem } = useObjectMetadataItem({
    objectNameSingular,
  });
  const { labelIdentifierFieldMetadataItem } =
    useLabelIdentifierFieldMetadataItem({
      objectNameSingular,
    });

  const currentWorkspace = useAtomStateValue(currentWorkspaceState);
  const workspaceCustomApplicationId =
    currentWorkspace?.workspaceCustomApplication?.id;

  const visibleFields = useFieldsWidgetFields(objectMetadataItem);
  const { i18n } = useLingui();

  const { groups, displayMode } = useMemo<{
    groups: FieldsWidgetGroup[];
    displayMode: FieldsWidgetDisplayMode;
  }>(() => {
    if (!isDefined(objectMetadataItem) || isViewLoading) {
      return { groups: [], displayMode: 'grouped' };
    }

    const activeFields = visibleFields.filter((field) => field.isActive);

    if (isDefined(view) && isNonEmptyArray(view.viewFieldGroups)) {
      const sortedGroups = view.viewFieldGroups.toSorted(
        (a, b) => a.position - b.position,
      );

      let globalIndex = 0;

      const resultGroups = sortedGroups
        .filter((group) => group.isVisible)
        .map((group) => {
          const groupFields = [...(group.viewFields ?? [])].sort(
            (a, b) => a.position - b.position,
          );

          const fields: FieldsWidgetGroupField[] = groupFields
            .filter((field) => field.isVisible)
            .map((viewField) => {
              const fieldMetadataItem = activeFields.find(
                (f) => f.id === viewField.fieldMetadataId,
              );

              if (!isDefined(fieldMetadataItem)) {
                return null;
              }

              const field: FieldsWidgetGroupField = {
                fieldMetadataItem,
                position: viewField.position,
                isVisible: viewField.isVisible,
                globalIndex: globalIndex++,
                conditionalAvailability: viewField.conditionalAvailability,
              };

              return field;
            })
            .filter(isDefined);

          return {
            id: group.id,
            name: group.name,
            position: group.position,
            isVisible: group.isVisible,
            isCollapsedByDefault: group.isCollapsedByDefault,
            fields,
          };
        })
        .filter((group) => group.fields.length > 0);

      return { groups: resultGroups, displayMode: 'grouped' };
    }

    if (isDefined(view) && isNonEmptyArray(view.viewFields)) {
      let globalIndex = 0;

      const fields: FieldsWidgetGroupField[] = [...view.viewFields]
        .sort((a, b) => a.position - b.position)
        .filter((viewField) => viewField.isVisible)
        .map((viewField) => {
          const fieldMetadataItem = activeFields.find(
            (f) => f.id === viewField.fieldMetadataId,
          );

          if (!isDefined(fieldMetadataItem)) {
            return null;
          }

          return {
            fieldMetadataItem,
            position: viewField.position,
            isVisible: viewField.isVisible,
            globalIndex: globalIndex++,
            conditionalAvailability: viewField.conditionalAvailability,
          };
        })
        .filter(isDefined);

      return {
        groups:
          fields.length > 0
            ? [
                {
                  id: `${viewId}-ungrouped`,
                  name: '',
                  position: 0,
                  isVisible: true,
                  isCollapsedByDefault: false,
                  fields,
                },
              ]
            : [],
        displayMode: 'inline',
      };
    }

    return {
      groups: filterDraftGroupsForDisplay(
        buildDefaultFieldsWidgetGroups({
          fields: visibleFields,
          labelIdentifierFieldMetadataItemId:
            labelIdentifierFieldMetadataItem?.id,
          workspaceCustomApplicationId,
        }),
      ),
      displayMode: 'grouped',
    };
  }, [
    objectMetadataItem,
    visibleFields,
    labelIdentifierFieldMetadataItem,
    view,
    isViewLoading,
    viewId,
    workspaceCustomApplicationId,
    // oxlint-disable-next-line react-hooks/exhaustive-deps
    i18n.locale,
  ]);

  return {
    groups,
    displayMode,
    isFromView:
      isDefined(view) &&
      (isNonEmptyArray(view.viewFieldGroups) ||
        isNonEmptyArray(view.viewFields)),
  };
};
