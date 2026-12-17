import { type RecordIndexViewScope } from '@/object-record/record-index/types/RecordIndexViewScope';
import { type View } from '@/views/types/View';

export const resolveCurrentViewSnapshot = ({
  viewId,
  viewScope,
  unscopedView,
}: {
  viewId: string;
  viewScope?: RecordIndexViewScope;
  unscopedView?: View;
}) => {
  const currentView = viewScope?.currentView ?? unscopedView;

  return currentView?.id === viewId ? { currentView, viewScope } : undefined;
};
