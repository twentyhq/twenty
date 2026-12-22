import { type View } from '@/views/types/View';

export const computeVisibleViewPills = <
  TView extends Pick<View, 'id' | 'isPrivate'>,
>({
  visibleViews,
  currentViewId,
  overflowingViewIds,
}: {
  visibleViews: TView[];
  currentViewId: string | undefined;
  overflowingViewIds: Set<string>;
}): TView[] => {
  const pinnedViews = visibleViews.filter(
    ({ id, isPrivate }) => !isPrivate && !overflowingViewIds.has(id),
  );
  const openViewOutsidePinnedViews = visibleViews.filter(
    ({ id }) =>
      id === currentViewId && !pinnedViews.some((view) => view.id === id),
  );

  return [...pinnedViews, ...openViewOutsidePinnedViews];
};
