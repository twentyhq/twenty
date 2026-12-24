import { type View } from '@/views/types/View';

export const getPillViews = <TView extends Pick<View, 'id' | 'isPrivate'>>({
  visibleViews,
  currentViewId,
}: {
  visibleViews: TView[];
  currentViewId: string | undefined;
}): TView[] => [
  ...visibleViews.filter(({ isPrivate }) => !isPrivate),
  ...visibleViews.filter(
    ({ id, isPrivate }) => isPrivate && id === currentViewId,
  ),
];
