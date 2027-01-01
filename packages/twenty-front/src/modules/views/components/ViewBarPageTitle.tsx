import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { useRecordIndexLabel } from '@/object-record/record-index/hooks/useRecordIndexLabel';
import { PageTitle } from '@/ui/utilities/page-title/components/PageTitle';
import { useGetCurrentViewOnly } from '@/views/hooks/useGetCurrentViewOnly';

export const ViewBarPageTitle = () => {
  const { objectMetadataItem } = useRecordIndexContextOrThrow();
  const { currentView } = useGetCurrentViewOnly();
  const label = useRecordIndexLabel(objectMetadataItem);
  const pageTitle = currentView?.name
    ? `${currentView.name} - ${label}`
    : label;

  return <PageTitle title={pageTitle} />;
};
