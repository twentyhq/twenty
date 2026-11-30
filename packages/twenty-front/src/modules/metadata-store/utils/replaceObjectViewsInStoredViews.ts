import { type FlatView } from '@/metadata-store/types/FlatView';

export const replaceObjectViewsInStoredViews = <
  TView extends Pick<FlatView, 'id' | 'objectMetadataId'>,
>({
  storedViews,
  objectMetadataId,
  objectViews,
}: {
  storedViews: TView[];
  objectMetadataId: string;
  objectViews: TView[];
}): { views: TView[]; viewIdsKeepingChildren: Set<string> } => {
  const otherObjectViews = storedViews.filter(
    (view) => view.objectMetadataId !== objectMetadataId,
  );

  return {
    views: [...otherObjectViews, ...objectViews],
    viewIdsKeepingChildren: new Set(otherObjectViews.map((view) => view.id)),
  };
};
