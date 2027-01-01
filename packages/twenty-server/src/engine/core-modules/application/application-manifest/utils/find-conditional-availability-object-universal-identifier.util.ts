import { isDefined } from 'twenty-shared/utils';

import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';

type ConditionalAvailabilityParent =
  | { type: 'view'; universalIdentifier: string }
  | { type: 'pageLayout'; universalIdentifier: string }
  | { type: 'pageLayoutTab'; universalIdentifier: string };

type ParentFlatEntityMaps = Pick<
  AllFlatEntityMaps,
  'flatViewMaps' | 'flatPageLayoutMaps' | 'flatPageLayoutTabMaps'
>;

export const findConditionalAvailabilityObjectUniversalIdentifier = ({
  parent,
  allFlatEntityMapsList,
}: {
  parent: ConditionalAvailabilityParent;
  allFlatEntityMapsList: ParentFlatEntityMaps[];
}): string | undefined => {
  switch (parent.type) {
    case 'view':
      return (
        allFlatEntityMapsList
          .map(
            ({ flatViewMaps }) =>
              flatViewMaps.byUniversalIdentifier[parent.universalIdentifier],
          )
          .find(isDefined)?.objectMetadataUniversalIdentifier ?? undefined
      );
    case 'pageLayout':
      return (
        allFlatEntityMapsList
          .map(
            ({ flatPageLayoutMaps }) =>
              flatPageLayoutMaps.byUniversalIdentifier[
                parent.universalIdentifier
              ],
          )
          .find(isDefined)?.objectMetadataUniversalIdentifier ?? undefined
      );
    case 'pageLayoutTab': {
      const flatPageLayoutTab = allFlatEntityMapsList
        .map(
          ({ flatPageLayoutTabMaps }) =>
            flatPageLayoutTabMaps.byUniversalIdentifier[
              parent.universalIdentifier
            ],
        )
        .find(isDefined);

      return isDefined(flatPageLayoutTab)
        ? findConditionalAvailabilityObjectUniversalIdentifier({
            parent: {
              type: 'pageLayout',
              universalIdentifier:
                flatPageLayoutTab.pageLayoutUniversalIdentifier,
            },
            allFlatEntityMapsList,
          })
        : undefined;
    }
  }
};
