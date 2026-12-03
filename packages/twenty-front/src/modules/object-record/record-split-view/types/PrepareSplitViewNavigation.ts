import { type RecordShowParentView } from '@/context-store/types/RecordShowParentView';
import { type To } from 'react-router-dom';

type NavigationTarget = {
  to: To;
  state?: unknown;
};

export type PrepareSplitViewNavigation = (
  target: NavigationTarget & {
    shouldStayInPane?: boolean;
    parentView?: RecordShowParentView;
  },
) => NavigationTarget;
