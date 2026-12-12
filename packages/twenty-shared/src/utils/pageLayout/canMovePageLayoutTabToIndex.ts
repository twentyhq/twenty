import { PageLayoutType } from '@/types';

export const canMovePageLayoutTabToIndex = ({
  pageLayoutType,
  isFirstTabPinned,
  currentIndex,
  targetIndex,
  activeTabCount,
}: {
  pageLayoutType: PageLayoutType;
  isFirstTabPinned: boolean;
  currentIndex: number;
  targetIndex: number;
  activeTabCount: number;
}) => {
  const minimumIndex =
    pageLayoutType === PageLayoutType.RECORD_PAGE &&
    isFirstTabPinned &&
    currentIndex > 0
      ? 1
      : 0;

  return (
    currentIndex >= 0 &&
    currentIndex < activeTabCount &&
    targetIndex >= minimumIndex &&
    targetIndex < activeTabCount
  );
};
