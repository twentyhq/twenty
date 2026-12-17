import { type View } from '@/views/types/View';
import { isDefined } from 'twenty-shared/utils';

type ViewReference = Pick<View, 'id'>;

export const getViewDeletionDecision = ({
  viewId,
  currentView,
  views,
  fallbackViewId,
}: {
  viewId: string;
  currentView?: ViewReference;
  views: ViewReference[];
  fallbackViewId?: string;
}):
  | { status: 'stale' | 'last-view' }
  | { status: 'allowed'; nextViewId?: string } => {
  if (!views.some((view) => view.id === viewId)) {
    return { status: 'stale' };
  }

  const remainingView = views.find((view) => view.id !== viewId);

  if (!isDefined(remainingView)) {
    return { status: 'last-view' };
  }

  return {
    status: 'allowed',
    nextViewId:
      viewId === currentView?.id
        ? (fallbackViewId ?? remainingView.id)
        : undefined,
  };
};
