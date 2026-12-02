import { PageLayoutRendererContent } from '@/page-layout/components/PageLayoutRendererContent';
import { PageLayoutRendererProvider } from '@/page-layout/components/PageLayoutRendererProvider';
import 'react-grid-layout/css/styles.css';
import 'react-resizable/css/styles.css';

type PageLayoutRendererProps = {
  pageLayoutId: string;
};

export const PageLayoutRenderer = ({
  pageLayoutId,
}: PageLayoutRendererProps) => (
  <PageLayoutRendererProvider pageLayoutId={pageLayoutId}>
    <PageLayoutRendererContent />
  </PageLayoutRendererProvider>
);
