import { type DraftPageLayoutFilter } from '@/page-layout/dashboard-filters/types/DraftPageLayoutFilter';
import { getDraftPageLayoutFilterBindings } from '@/page-layout/dashboard-filters/utils/getDraftPageLayoutFilterBindings';
import { type DraftPageLayoutDateFilterEdit } from '@/page-layout/types/DraftPageLayout';
import { type PageLayoutWidget } from '@/page-layout/types/PageLayoutWidget';
import { isNonEmptyString, isUndefined } from '@sniptt/guards';
import { type PageLayoutFilter } from '~/generated-metadata/graphql';

export const getDraftPageLayoutFilter = ({
  filter,
  edit,
  activeWidgets,
}: {
  filter: Pick<
    PageLayoutFilter,
    'id' | 'label' | 'type' | 'position' | 'bindings'
  > &
    Partial<Pick<PageLayoutFilter, 'icon' | 'defaultValue'>>;
  edit: DraftPageLayoutDateFilterEdit | undefined;
  activeWidgets: Pick<
    PageLayoutWidget,
    'id' | 'objectMetadataId' | 'configuration'
  >[];
}): DraftPageLayoutFilter => {
  const { bindings, hasChanges: hasBindingChanges } =
    getDraftPageLayoutFilterBindings({
      savedBindings: filter.bindings,
      bindingEdits: edit?.widgetBindings ?? {},
      widgets: activeWidgets,
    });
  const editedLabel = edit?.label?.trim();
  const label = isNonEmptyString(editedLabel) ? editedLabel : filter.label;
  const defaultValueEdit = edit?.defaultValue;
  const savedDefaultValue = filter.defaultValue ?? null;

  return {
    input: {
      id: filter.id,
      label,
      type: filter.type,
      position: filter.position,
      ...(isUndefined(defaultValueEdit)
        ? {}
        : { defaultValue: defaultValueEdit }),
      ...(hasBindingChanges ? { bindings } : {}),
    },
    bindings,
    defaultValue: isUndefined(defaultValueEdit)
      ? savedDefaultValue
      : defaultValueEdit,
    icon: filter.icon ?? null,
    hasChanges:
      hasBindingChanges ||
      label !== filter.label ||
      !isUndefined(defaultValueEdit),
  };
};
