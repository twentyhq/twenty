import { isDashboardDateFilterChart } from '@/page-layout/dashboard-filters/utils/isDashboardDateFilterChart';
import { type DraftPageLayout } from '@/page-layout/types/DraftPageLayout';
import { isDefined } from 'twenty-shared/utils';
import {
  PageLayoutFilterType,
  type PageLayoutFilterDefaultValue,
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
    defaultValue: PageLayoutFilterDefaultValue | null;
    icon: string | null;
    hasChanges: boolean;
  }[] = [];
  let position = Math.max(
    -1,
    ...Array.from(savedFilters.values(), (filter) => filter.position),
  );

  for (const id of new Set([...savedFilters.keys(), ...Object.keys(edits)])) {
    const savedFilter = savedFilters.get(id);
    const edit = edits[id];

    if (edit?.isDeleted === true) {
      continue;
    }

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

    const label = edit?.label ?? savedFilter?.label;
    if (!isDefined(label) || (!isDefined(savedFilter) && !bindingsChanged)) {
      continue;
    }

    const bindings = [...bindingsByWidgetId.values()];
    const defaultValue =
      edit?.defaultValue === undefined
        ? (savedFilter?.defaultValue ?? null)
        : edit.defaultValue;
    const input: UpdatePageLayoutFilterInput = {
      id,
      label,
      type: savedFilter?.type ?? PageLayoutFilterType.DATE,
      position: savedFilter?.position ?? ++position,
      ...(edit?.defaultValue === undefined
        ? {}
        : { defaultValue: edit.defaultValue }),
      ...(bindingsChanged
        ? {
            bindings: bindings.filter(({ pageLayoutWidgetId }) =>
              widgetsById.has(pageLayoutWidgetId),
            ),
          }
        : {}),
    };

    filters.push({
      input,
      bindings,
      defaultValue,
      icon: savedFilter?.icon ?? null,
      hasChanges:
        bindingsChanged ||
        label !== savedFilter?.label ||
        edit?.defaultValue !== undefined,
    });
  }

  return filters;
};
