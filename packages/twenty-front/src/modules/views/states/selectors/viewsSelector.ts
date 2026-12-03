import { metadataStoreState } from '@/metadata-store/states/metadataStoreState';
import { type FlatObjectMetadataItem } from '@/metadata-store/types/FlatObjectMetadataItem';
import { type FlatView } from '@/metadata-store/types/FlatView';
import { type FlatViewField } from '@/metadata-store/types/FlatViewField';
import { type FlatViewFieldGroup } from '@/metadata-store/types/FlatViewFieldGroup';
import { type FlatViewFilter } from '@/metadata-store/types/FlatViewFilter';
import { type FlatViewFilterGroup } from '@/metadata-store/types/FlatViewFilterGroup';
import { type FlatViewGroup } from '@/metadata-store/types/FlatViewGroup';
import { type FlatViewSort } from '@/metadata-store/types/FlatViewSort';
import { omitForeignKeyAggregators } from '@/metadata-store/utils/omitForeignKeyAggregators';
import { createAtomSelector } from '@/ui/utilities/state/jotai/utils/createAtomSelector';
import { type ViewWithRelations } from '@/views/types/ViewWithRelations';
import { getChildrenByIds } from '@/views/utils/getChildrenByIds';
import { resolveViewNamePlaceholders } from '@/views/utils/resolveViewNamePlaceholders';

export const viewsSelector = createAtomSelector<ViewWithRelations[]>({
  key: 'viewsSelector',
  get: ({ get }) => {
    const allFlatViews = get(metadataStoreState, 'views').current as FlatView[];
    const flatViews = allFlatViews.filter((view) => view.isActive);
    const flatObjectMetadataItems = get(
      metadataStoreState,
      'objectMetadataItems',
    ).current as FlatObjectMetadataItem[];

    const objectMetadataItemsById = new Map(
      flatObjectMetadataItems.map((item) => [item.id, item]),
    );

    const allFlatViewFields = get(metadataStoreState, 'viewFields')
      .current as FlatViewField[];
    const flatViewFilters = get(metadataStoreState, 'viewFilters')
      .current as FlatViewFilter[];
    const flatViewSorts = get(metadataStoreState, 'viewSorts')
      .current as FlatViewSort[];
    const flatViewGroups = get(metadataStoreState, 'viewGroups')
      .current as FlatViewGroup[];
    const flatViewFilterGroups = get(metadataStoreState, 'viewFilterGroups')
      .current as FlatViewFilterGroup[];
    const allFlatViewFieldGroups = get(metadataStoreState, 'viewFieldGroups')
      .current as FlatViewFieldGroup[];

    const viewFieldsById = new Map(
      allFlatViewFields
        .filter((field) => field.isActive)
        .map((field) => [field.id, field]),
    );
    const viewFiltersById = new Map(
      flatViewFilters.map((filter) => [filter.id, filter]),
    );
    const viewSortsById = new Map(flatViewSorts.map((sort) => [sort.id, sort]));
    const viewGroupsById = new Map(
      flatViewGroups.map((group) => [group.id, group]),
    );
    const viewFilterGroupsById = new Map(
      flatViewFilterGroups.map((filterGroup) => [filterGroup.id, filterGroup]),
    );
    const viewFieldGroupsById = new Map(
      allFlatViewFieldGroups
        .filter((fieldGroup) => fieldGroup.isActive)
        .map((fieldGroup) => [fieldGroup.id, fieldGroup]),
    );

    return flatViews.map((view) => {
      const viewFields = getChildrenByIds(view.viewFieldIds, viewFieldsById);

      return {
        ...omitForeignKeyAggregators({
          parentMetadataEntityKey: 'views',
          parent: view,
        }),
        name: resolveViewNamePlaceholders(
          view.name,
          objectMetadataItemsById.get(view.objectMetadataId),
        ),
        viewFields,
        viewFilters: getChildrenByIds(view.viewFilterIds, viewFiltersById),
        viewSorts: getChildrenByIds(view.viewSortIds, viewSortsById),
        viewGroups: getChildrenByIds(view.viewGroupIds, viewGroupsById),
        viewFilterGroups: getChildrenByIds(
          view.viewFilterGroupIds,
          viewFilterGroupsById,
        ),
        viewFieldGroups: getChildrenByIds(
          view.viewFieldGroupIds,
          viewFieldGroupsById,
        ).map((fieldGroup) => ({
          ...fieldGroup,
          viewFields: viewFields.filter(
            (field) => field.viewFieldGroupId === fieldGroup.id,
          ),
        })),
      };
    }) as ViewWithRelations[];
  },
});
