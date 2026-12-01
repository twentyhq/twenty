import { isDefined } from 'twenty-shared/utils';

import { findCoreObjectShowPage } from '@/object-core/utils/findCoreObjectShowPage';
import { RecordShowPageContent } from '@/object-record/record-show/components/RecordShowPageContent';

type RecordShowRouteContentProps = {
  objectNameSingular?: string;
  objectRecordId?: string;
};

export const RecordShowRouteContent = ({
  objectNameSingular,
  objectRecordId,
}: RecordShowRouteContentProps) => {
  const CoreObjectShowPage = findCoreObjectShowPage(objectNameSingular);

  if (isDefined(CoreObjectShowPage) && isDefined(objectRecordId)) {
    return <CoreObjectShowPage objectRecordId={objectRecordId} />;
  }

  return (
    <RecordShowPageContent
      parameters={{ objectNameSingular, objectRecordId }}
    />
  );
};
