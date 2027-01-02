import { isObject } from '@sniptt/guards';
import { type RecordOutputSchemaV2 } from 'twenty-shared/workflow';

export const isRecordOutputSchemaV2 = (
  outputSchema: unknown,
): outputSchema is RecordOutputSchemaV2 => {
  return (
    isObject(outputSchema) &&
    '_outputSchemaType' in outputSchema &&
    outputSchema._outputSchemaType === 'RECORD'
  );
};
