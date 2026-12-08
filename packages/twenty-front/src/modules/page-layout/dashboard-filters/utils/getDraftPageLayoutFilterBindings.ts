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
  const findChart = (widgetId: string) =>
    widgets.find(
      ({ id, configuration }) =>
        id === widgetId &&
        isDashboardDateFilterChart(configuration.configurationType),
    );

  const savedFieldMetadataIdByWidgetId = new Map(
    savedBindings.map(({ pageLayoutWidgetId, fieldMetadataId }) => [
      pageLayoutWidgetId,
      fieldMetadataId,
    ]),
  );

  const changedBindings = Object.entries(bindingEdits).flatMap(
    ([widgetId, bindingEdit]) => {
      const chart = findChart(widgetId);

      if (
        !isDefined(bindingEdit) ||
        !isDefined(chart) ||
        chart.objectMetadataId !== bindingEdit.objectMetadataId ||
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
      isDefined(findChart(pageLayoutWidgetId)),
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
    // A chart removed or changed to another type is not a filter edit:
    // the server drops its binding along with the widget change.
    hasChanges:
      savedBindings.some(({ pageLayoutWidgetId }) =>
        isDisconnected(pageLayoutWidgetId),
      ) || isNonEmptyArray(changedBindings),
  };
};
