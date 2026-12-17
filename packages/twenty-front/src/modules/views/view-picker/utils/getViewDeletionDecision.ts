import { type View } from '@/views/types/View';
import { isDefined } from 'twenty-shared/utils';

type ViewReference = Pick<View, 'id'>;

export const getViewDeletionDecision = ({
  viewId,
  currentViewId,
  viewScope,
  objectViews,
}: {
  viewId: string;
  currentViewId: string | undefined;
  viewScope?: {
    views: ViewReference[];
    currentView: ViewReference;
    fallbackViewId?: string;
  };
  objectViews?: ViewReference[];
}):
  | { status: 'stale' | 'last-view' }
  | { status: 'allowed'; nextViewId?: string } => {
  const views = viewScope?.views ?? objectViews;
  const hasViewChanged =
    isDefined(viewScope) && viewScope.currentView.id !== currentViewId;

  if (hasViewChanged || !views?.some((view) => view.id === viewId)) {
    return { status: 'stale' };
  }

  const remainingView = views.find((view) => view.id !== viewId);

  if (!isDefined(remainingView)) {
    return { status: 'last-view' };
  }

  return {
    status: 'allowed',
    nextViewId:
      viewId === currentViewId
        ? (viewScope?.fallbackViewId ?? remainingView.id)
        : undefined,
  };
};
