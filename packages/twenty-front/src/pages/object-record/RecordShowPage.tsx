import { useParams } from 'react-router-dom';

import { type RecordShowPageParameters } from '@/object-record/record-show/components/RecordShowPageContent';
import { RecordShowRoute } from '@/object-record/record-show/components/RecordShowRoute';

export const RecordShowPage = () => {
  const { objectNameSingular, objectRecordId } =
    useParams<RecordShowPageParameters>();

  return (
    <RecordShowRoute
      objectNameSingular={objectNameSingular}
      objectRecordId={objectRecordId}
    />
  );
};
