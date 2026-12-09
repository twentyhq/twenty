import { useContext } from 'react';

import { SecondPaneCloseButton } from '@/pane-page/components/SecondPaneCloseButton';
import { PaneContext } from '@/pane-page/contexts/PaneContext';
import { PageCardHeader } from '@/ui/layout/page/components/PageCardHeader';
import { PageCardLayout } from '@/ui/layout/page/components/PageCardLayout';
import { WorkspaceRouteUnavailable } from '@/ui/layout/page/components/WorkspaceRouteUnavailable';

export const RecordShowPageUnavailable = () => {
  const pane = useContext(PaneContext);

  if (pane?.panePosition !== 'second') {
    return <WorkspaceRouteUnavailable />;
  }

  return (
    <PageCardLayout
      header={<PageCardHeader actionButton={<SecondPaneCloseButton />} />}
    >
      <WorkspaceRouteUnavailable />
    </PageCardLayout>
  );
};
