import { useUpsertRecordsInStore } from '@/object-record/record-store/hooks/useUpsertRecordsInStore';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { useLayoutEffect } from 'react';

type UpsertRecordsInStoreEffectProps = {
  records: ObjectRecord[];
};

export const UpsertRecordsInStoreEffect = ({
  records,
}: UpsertRecordsInStoreEffectProps) => {
  const { upsertRecordsInStore } = useUpsertRecordsInStore();

  // Before paint, so what waited for these records never shows a fallback first
  useLayoutEffect(() => {
    upsertRecordsInStore({ partialRecords: records });
  }, [records, upsertRecordsInStore]);

  return null;
};
