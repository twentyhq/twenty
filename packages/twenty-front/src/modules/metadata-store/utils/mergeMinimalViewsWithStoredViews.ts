import { type FlatView } from '@/metadata-store/types/FlatView';
import { type FindMinimalMetadataQuery } from '@/metadata-store/types/MinimalMetadata';

export const mergeMinimalViewsWithStoredViews = ({
  minimalViews,
  storedViews,
}: {
  minimalViews: FindMinimalMetadataQuery['minimalMetadata']['views'];
  storedViews: FlatView[];
}): FlatView[] => {
  const storedViewsById = new Map(storedViews.map((view) => [view.id, view]));

  return minimalViews.map(
    ({ __typename: _typename, ...minimalView }) =>
      ({
        ...storedViewsById.get(minimalView.id),
        ...minimalView,
      }) as FlatView,
  );
};
