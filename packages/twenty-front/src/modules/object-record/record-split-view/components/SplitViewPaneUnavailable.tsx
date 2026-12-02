import { SplitViewOtherPaneToggle } from '@/object-record/record-split-view/components/SplitViewOtherPaneToggle';
import { SplitViewPaneCloseButton } from '@/object-record/record-split-view/components/SplitViewPaneCloseButton';
import { PageCardHeader } from '@/ui/layout/page/components/PageCardHeader';
import { PageCardLayout } from '@/ui/layout/page/components/PageCardLayout';
import { WorkspaceRouteUnavailable } from '@/ui/layout/page/components/WorkspaceRouteUnavailable';

export const SplitViewPaneUnavailable = () => (
  <PageCardLayout
    header={
      <PageCardHeader
        breadcrumb={<SplitViewOtherPaneToggle />}
        actionButton={<SplitViewPaneCloseButton />}
      />
    }
  >
    <WorkspaceRouteUnavailable />
  </PageCardLayout>
);
