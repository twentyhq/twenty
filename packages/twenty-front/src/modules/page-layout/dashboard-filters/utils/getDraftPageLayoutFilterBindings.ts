import { isDashboardDateFilterChart } from '@/page-layout/dashboard-filters/utils/isDashboardDateFilterChart';
import { type DraftPageLayoutDateFilterEdit } from '@/page-layout/types/DraftPageLayout';
import { type PageLayoutWidget } from '@/page-layout/types/PageLayoutWidget';
import { isNull } from '@sniptt/guards';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { type UpdatePageLayoutFilterBindingInput } from '~/generated-metadata/graphql';

export const getDraftPageLayoutFilterBindings = ({
  savedBindings,
  bindingEdits,
  widgets,
}: {
  savedBindings: UpdatePageLayoutFilterBindingInput[];
  bindingEdits: NonNullable<DraftPageLayoutDateFilterEdit['widgetBindings']>;
  widgets: Pick<
    PageLayoutWidget,
    'id' | 'objectMetadataId' | 'configuration'
  >[];
}) => {
  const savedFieldMetadataIdByWidgetId = new Map(
    savedBindings.map(({ pageLayoutWidgetId, fieldMetadataId }) => [
      pageLayoutWidgetId,
      fieldMetadataId,
    ]),
  );

  const changedBindings = Object.entries(bindingEdits).flatMap(
    ([widgetId, bindingEdit]) => {
      const widget = widgets.find(({ id }) => id === widgetId);

      if (
        !isDefined(bindingEdit) ||
        !isDefined(widget) ||
        widget.objectMetadataId !== bindingEdit.objectMetadataId ||
        (!savedFieldMetadataIdByWidgetId.has(widgetId) &&
          !isDashboardDateFilterChart(
            widget.configuration.configurationType,
          )) ||
        savedFieldMetadataIdByWidgetId.get(widgetId) ===
          bindingEdit.fieldMetadataId
      ) {
        return [];
      }

      return [
        {
          pageLayoutWidgetId: widgetId,
          fieldMetadataId: bindingEdit.fieldMetadataId,
        },
      ];
    },
  );

  const changedFieldMetadataIdByWidgetId = new Map(
    changedBindings.map(({ pageLayoutWidgetId, fieldMetadataId }) => [
      pageLayoutWidgetId,
      fieldMetadataId,
    ]),
  );

  const isDisconnected = (widgetId: string) => isNull(bindingEdits[widgetId]);

  const keptSavedBindings = savedBindings.filter(
    ({ pageLayoutWidgetId }) =>
      !isDisconnected(pageLayoutWidgetId) &&
      widgets.some(({ id }) => id === pageLayoutWidgetId),
  );

  return {
    bindings: [
      ...keptSavedBindings.map(({ pageLayoutWidgetId, fieldMetadataId }) => ({
        pageLayoutWidgetId,
        fieldMetadataId:
          changedFieldMetadataIdByWidgetId.get(pageLayoutWidgetId) ??
          fieldMetadataId,
      })),
      ...changedBindings.filter(
        ({ pageLayoutWidgetId }) =>
          !savedFieldMetadataIdByWidgetId.has(pageLayoutWidgetId),
      ),
    ],
    hasChanges:
      savedBindings.some(({ pageLayoutWidgetId }) =>
        isDisconnected(pageLayoutWidgetId),
      ) || isNonEmptyArray(changedBindings),
  };
};
