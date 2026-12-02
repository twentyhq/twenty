import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { useRecordIndexExportParameters } from '@/object-record/record-index/export/hooks/useRecordIndexExportParameters';
import { createRecordExportConnection } from '@/record-export/utils/createRecordExportConnection';
import { useState } from 'react';

export const useRecordIndexAsyncExportRecords = ({
  objectMetadataItem,
  recordIndexId,
  onProgress,
}: {
  objectMetadataItem: EnrichedObjectMetadataItem;
  recordIndexId: string;
  onProgress?: (progress: number) => void;
}) => {
  const parameters = useRecordIndexExportParameters({
    objectMetadataItem,
    recordIndexId,
  });
  const [connection] = useState(createRecordExportConnection);
  return {
    download: () => connection.exportRecords({ input: parameters, onProgress }),
    cancel: connection.cancel,
  };
};
