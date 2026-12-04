import { isDashboardDateFilterChart } from '@/page-layout/dashboard-filters/utils/isDashboardDateFilterChart';
import { type DraftPageLayout } from '@/page-layout/types/DraftPageLayout';
import { isDefined } from 'twenty-shared/utils';
import {
  PageLayoutFilterType,
  type UpdatePageLayoutFilterBindingInput,
  type UpdatePageLayoutFilterInput,
} from '~/generated-metadata/graphql';

export const getDraftPageLayoutFilters = (draft: DraftPageLayout) => {
  const savedFilters = new Map(
    draft.filters?.map((filter) => [filter.id, filter]),
  );
  const edits = draft.dateFilterEdits ?? {};
  const widgetsById = new Map(
    draft.tabs
      .filter((tab) => tab.isActive)
      .flatMap((tab) =>
        tab.widgets
          .filter((widget) => widget.isActive)
          .map((widget) => [widget.id, widget] as const),
      ),
  );
  const filters: {
    input: UpdatePageLayoutFilterInput;
    bindings: UpdatePageLayoutFilterBindingInput[];
  }[] = [];
  let position = Math.max(
    -1,
    ...Array.from(savedFilters.values(), (filter) => filter.position),
  );

  for (const id of new Set([...savedFilters.keys(), ...Object.keys(edits)])) {
    const savedFilter = savedFilters.get(id);
    const edit = edits[id];
    const bindingsByWidgetId = new Map(
      savedFilter?.bindings.map(({ pageLayoutWidgetId, fieldMetadataId }) => [
        pageLayoutWidgetId,
        { pageLayoutWidgetId, fieldMetadataId },
      ]),
    );
    let bindingsChanged = false;

    for (const [widgetId, binding] of Object.entries(
      edit?.widgetBindings ?? {},
    )) {
      if (binding === null) {
        bindingsChanged =
          bindingsByWidgetId.delete(widgetId) || bindingsChanged;
        continue;
      }

      const widget = widgetsById.get(widgetId);

      if (
        !isDefined(widget) ||
        widget.objectMetadataId !== binding.objectMetadataId ||
        !isDashboardDateFilterChart(widget.configuration.configurationType) ||
        bindingsByWidgetId.get(widgetId)?.fieldMetadataId ===
          binding.fieldMetadataId
      ) {
        continue;
      }

      bindingsByWidgetId.set(widgetId, {
        pageLayoutWidgetId: widgetId,
        fieldMetadataId: binding.fieldMetadataId,
      });
      bindingsChanged = true;
    }

    if (!isDefined(savedFilter) && (!isDefined(edit) || !bindingsChanged)) {
      continue;
    }

    const bindings = [...bindingsByWidgetId.values()];
    const input: UpdatePageLayoutFilterInput = isDefined(savedFilter)
      ? {
          id,
          label: savedFilter.label,
          type: savedFilter.type,
          position: savedFilter.position,
        }
      : {
          id,
          label: edit.label,
          type: PageLayoutFilterType.DATE,
          position: ++position,
        };

    filters.push({
      input: bindingsChanged
        ? {
            ...input,
            bindings: bindings.filter(({ pageLayoutWidgetId }) =>
              widgetsById.has(pageLayoutWidgetId),
            ),
          }
        : input,
      bindings,
    });
  }

  return filters;
};
