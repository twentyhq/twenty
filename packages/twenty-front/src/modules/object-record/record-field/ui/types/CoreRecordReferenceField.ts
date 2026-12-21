import { type ComponentType } from 'react';

export type CoreRecordReferenceField = {
  objectNameSingular: string;
  fieldName: string;
  coreRecordIdFieldName: string;
} & (
  | {
      displayType?: 'chip';
      CoreRecordDisplay: ComponentType<{ coreRecordId: string }>;
      EmptyCoreRecordDisplay?: ComponentType;
    }
  | {
      displayType: 'text';
      CoreRecordDisplay: ComponentType<{
        coreRecordId: string | null | undefined;
      }>;
      EmptyCoreRecordDisplay?: never;
    }
);
