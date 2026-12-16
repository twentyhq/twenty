import { type FlatViewFilterGroup } from 'src/engine/metadata-modules/flat-view-filter-group/types/flat-view-filter-group.type';
import { type FlatViewFilter } from 'src/engine/metadata-modules/flat-view-filter/types/flat-view-filter.type';
import { isFlatEntityActive } from 'src/engine/metadata-modules/overrides/utils/is-flat-entity-active.util';
import { resolveEffectiveFlatEntityProperty } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity-property.util';

export const collectViewFilterGroupDescendants = ({
  viewFilterGroupId,
  flatViewFilterGroups,
  flatViewFilters,
}: {
  viewFilterGroupId: string;
  flatViewFilterGroups: FlatViewFilterGroup[];
  flatViewFilters: FlatViewFilter[];
}): {
  childViewFilterGroups: FlatViewFilterGroup[];
  viewFilters: FlatViewFilter[];
} => {
  const directChildViewFilterGroups = flatViewFilterGroups.filter(
    (flatViewFilterGroup) =>
      isFlatEntityActive({
        metadataName: 'viewFilterGroup',
        flatEntity: flatViewFilterGroup,
      }) &&
      resolveEffectiveFlatEntityProperty({
        metadataName: 'viewFilterGroup',
        flatEntity: flatViewFilterGroup,
        property: 'parentViewFilterGroupId',
      }) === viewFilterGroupId,
  );
  const directChildIds = new Set(
    directChildViewFilterGroups.map(({ id }) => id),
  );
  const nestedDescendants = directChildViewFilterGroups.map(({ id }) =>
    collectViewFilterGroupDescendants({
      viewFilterGroupId: id,
      flatViewFilterGroups: flatViewFilterGroups.filter(
        (flatViewFilterGroup) => !directChildIds.has(flatViewFilterGroup.id),
      ),
      flatViewFilters,
    }),
  );

  return {
    childViewFilterGroups: [
      ...directChildViewFilterGroups,
      ...nestedDescendants.flatMap(
        ({ childViewFilterGroups }) => childViewFilterGroups,
      ),
    ],
    viewFilters: [
      ...flatViewFilters.filter(
        (flatViewFilter) =>
          isFlatEntityActive({
            metadataName: 'viewFilter',
            flatEntity: flatViewFilter,
          }) &&
          resolveEffectiveFlatEntityProperty({
            metadataName: 'viewFilter',
            flatEntity: flatViewFilter,
            property: 'viewFilterGroupId',
          }) === viewFilterGroupId,
      ),
      ...nestedDescendants.flatMap(({ viewFilters }) => viewFilters),
    ],
  };
};
