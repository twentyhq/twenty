import { useEffect } from 'react';

import { useUpsertRecordsInStore } from '@/object-record/record-store/hooks/useUpsertRecordsInStore';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';

type SettingsDataModelObjectRecordsPreviewEffectProps = {
  records: ObjectRecord[];
};

export const SettingsDataModelObjectRecordsPreviewEffect = ({
  records,
}: SettingsDataModelObjectRecordsPreviewEffectProps) => {
  const { upsertRecordsInStore } = useUpsertRecordsInStore();

  useEffect(() => {
    upsertRecordsInStore({ partialRecords: records });
  }, [records, upsertRecordsInStore]);

  return null;
};
