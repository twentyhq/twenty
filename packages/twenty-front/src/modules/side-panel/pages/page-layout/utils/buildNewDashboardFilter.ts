import { type DashboardFilterBindingField } from '@/page-layout/dashboard-filters/types/DashboardFilterBindingField';
import { type NewDashboardFilter } from '@/side-panel/pages/page-layout/types/NewDashboardFilter';
import { v4 } from 'uuid';
import {
  type PageLayoutFilter,
  PageLayoutFilterType,
} from '~/generated-metadata/graphql';

export const buildNewDashboardFilter = ({
  filterId,
  widgetId,
  bindingField,
  newFilter,
  position,
}: {
  filterId: string;
  widgetId: string;
  bindingField: DashboardFilterBindingField;
  newFilter: NewDashboardFilter;
  position: number;
}): PageLayoutFilter => ({
  id: filterId,
  type: newFilter.type,
  label: newFilter.label,
  icon: newFilter.icon ?? null,
  fieldMetadataId:
    newFilter.type === PageLayoutFilterType.SELECT
      ? (bindingField.relationTargetFieldMetadataId ??
        bindingField.fieldMetadataId)
      : null,
  targetObjectMetadataId: newFilter.targetObjectMetadataId ?? null,
  position,
  bindings: [{ id: v4(), pageLayoutWidgetId: widgetId, ...bindingField }],
  defaultValue: newFilter.defaultValue ?? null,
});
