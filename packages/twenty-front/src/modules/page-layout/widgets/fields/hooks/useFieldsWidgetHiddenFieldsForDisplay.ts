import { fieldsWidgetEditorModeDraftComponentState } from '@/page-layout/states/fieldsWidgetEditorModeDraftComponentState';
import { fieldsWidgetGroupsDraftComponentState } from '@/page-layout/states/fieldsWidgetGroupsDraftComponentState';
import { fieldsWidgetUngroupedFieldsDraftComponentState } from '@/page-layout/states/fieldsWidgetUngroupedFieldsDraftComponentState';
import { useIsPageLayoutInEditMode } from '@/page-layout/hooks/useIsPageLayoutInEditMode';
import { useFieldsWidgetHiddenFields } from '@/page-layout/widgets/fields/hooks/useFieldsWidgetHiddenFields';
import { type FieldsWidgetGroupField } from '@/page-layout/widgets/fields/types/FieldsWidgetGroup';
import { getHiddenFieldsFromGroups } from '@/page-layout/widgets/fields/utils/getHiddenFieldsFromGroups';
import { useWidgetVisibilityContext } from '@/page-layout/hooks/useWidgetVisibilityContext';
import { useWidgetVisibilityFields } from '@/page-layout/hooks/useWidgetVisibilityFields';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { useMemo } from 'react';
import { evaluateConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';
import { isDefined } from 'twenty-shared/utils';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

type UseFieldsWidgetHiddenFieldsForDisplayParams = {
  widgetId: string;
  viewId: string | null;
  objectNameSingular: string;
};

export const useFieldsWidgetHiddenFieldsForDisplay = ({
  widgetId,
  viewId,
  objectNameSingular,
}: UseFieldsWidgetHiddenFieldsForDisplayParams) => {
  const isPageLayoutInEditMode = useIsPageLayoutInEditMode();

  const fieldsWidgetGroupsDraft = useAtomComponentStateValue(
    fieldsWidgetGroupsDraftComponentState,
  );

  const fieldsWidgetUngroupedFieldsDraft = useAtomComponentStateValue(
    fieldsWidgetUngroupedFieldsDraftComponentState,
  );

  const fieldsWidgetEditorModeDraft = useAtomComponentStateValue(
    fieldsWidgetEditorModeDraftComponentState,
  );

  const { hiddenFields: viewHiddenFields } = useFieldsWidgetHiddenFields({
    viewId,
    objectNameSingular,
  });

  const isConditionalAvailabilityEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_WIDGET_CONDITIONAL_AVAILABILITY_ENABLED,
  );
  const widgetVisibilityContext = useWidgetVisibilityContext();
  const widgetVisibilityFields = useWidgetVisibilityFields();

  const draftGroupsForWidget = fieldsWidgetGroupsDraft[widgetId];
  const draftEditorMode = fieldsWidgetEditorModeDraft[widgetId];
  const ungroupedFieldsForWidget = fieldsWidgetUngroupedFieldsDraft[widgetId];

  const hasDraftGroups =
    isDefined(draftGroupsForWidget) && draftGroupsForWidget.length > 0;

  const hasDraftUngroupedFields =
    isDefined(ungroupedFieldsForWidget) && ungroupedFieldsForWidget.length > 0;

  const hiddenFields = useMemo<FieldsWidgetGroupField[]>(() => {
    if (
      isPageLayoutInEditMode &&
      draftEditorMode === 'ungrouped' &&
      hasDraftUngroupedFields
    ) {
      let globalIndex = 0;

      return ungroupedFieldsForWidget
        .filter((field) => !field.isVisible)
        .sort((a, b) => a.position - b.position)
        .map((field) => ({
          ...field,
          globalIndex: globalIndex++,
        }));
    }

    if (isPageLayoutInEditMode && hasDraftGroups) {
      return getHiddenFieldsFromGroups(draftGroupsForWidget);
    }

    if (isPageLayoutInEditMode || !isConditionalAvailabilityEnabled) {
      return viewHiddenFields;
    }

    return viewHiddenFields
      .filter((field) =>
        evaluateConditionalEvaluationNode({
          node: field.conditionalAvailability,
          context: widgetVisibilityContext,
          fields: widgetVisibilityFields,
        }),
      )
      .map((field, index) => ({ ...field, globalIndex: index }));
  }, [
    isPageLayoutInEditMode,
    isConditionalAvailabilityEnabled,
    widgetVisibilityContext,
    widgetVisibilityFields,
    draftEditorMode,
    hasDraftGroups,
    hasDraftUngroupedFields,
    draftGroupsForWidget,
    ungroupedFieldsForWidget,
    viewHiddenFields,
  ]);

  return { hiddenFields };
};
