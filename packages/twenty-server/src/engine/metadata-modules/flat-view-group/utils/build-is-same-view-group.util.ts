import { type FlatView } from 'src/engine/metadata-modules/flat-view/types/flat-view.type';
import { resolveEffectiveFlatEntityProperty } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity-property.util';

type ViewGroupKey = {
  viewUniversalIdentifier: string;
  fieldValue: string;
};

// Groups don't store their field, so the owner's are only reused while the view is grouped by the owner's field
export const buildIsSameViewGroup = ({
  flatViews,
}: {
  flatViews: Pick<
    FlatView,
    | 'universalIdentifier'
    | 'applicationUniversalIdentifier'
    | 'mainGroupByFieldMetadataId'
    | 'overrides'
  >[];
}) => {
  const viewUniversalIdentifiersGroupedByOwnerField = new Set(
    flatViews
      .filter(
        (flatView) =>
          resolveEffectiveFlatEntityProperty({
            metadataName: 'view',
            flatEntity: flatView,
            property: 'mainGroupByFieldMetadataId',
          }) === flatView.mainGroupByFieldMetadataId,
      )
      .map(({ universalIdentifier }) => universalIdentifier),
  );

  return (viewGroup: ViewGroupKey, otherViewGroup: ViewGroupKey): boolean =>
    viewUniversalIdentifiersGroupedByOwnerField.has(
      otherViewGroup.viewUniversalIdentifier,
    ) &&
    viewGroup.viewUniversalIdentifier ===
      otherViewGroup.viewUniversalIdentifier &&
    viewGroup.fieldValue === otherViewGroup.fieldValue;
};
