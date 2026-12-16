import { HeadlessEngineCommandWrapperEffect } from '@/command-menu-item/engine-command/components/HeadlessEngineCommandWrapperEffect';
import { useNavigateOutsideSplitView } from '@/pane-page/hooks/useNavigateOutsideSplitView';
import { type PathParam } from 'react-router-dom';
import { type AppPath } from 'twenty-shared/types';
import { getAppPath } from 'twenty-shared/utils';

export const HeadlessNavigateEngineCommand = <T extends AppPath>({
  to,
  params,
  queryParams,
}: {
  to: T;
  params?: { [key in PathParam<T>]: string | null };
  queryParams?: Record<string, any>;
}) => {
  const navigateOutsideSplitView = useNavigateOutsideSplitView();

  const onExecute = () => {
    navigateOutsideSplitView(getAppPath(to, params, queryParams));
  };

  return <HeadlessEngineCommandWrapperEffect execute={onExecute} />;
};
