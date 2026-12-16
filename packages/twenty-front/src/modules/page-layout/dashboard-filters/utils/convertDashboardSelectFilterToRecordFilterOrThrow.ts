import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined, isRecordFilterValueValid } from 'twenty-shared/utils';
import { type PageLayoutFilter } from '~/generated-metadata/graphql';

export const convertDashboardSelectFilterToRecordFilterOrThrow = ({
  id,
  label,
  fieldMetadataId,
  defaultValue,
}: Pick<
  PageLayoutFilter,
  'id' | 'label' | 'fieldMetadataId' | 'defaultValue'
>): RecordFilter | undefined => {
  if (!isDefined(fieldMetadataId)) {
    throw new Error(doNotTranslate('A select filter requires a source field'));
  }

  if (!isDefined(defaultValue) || !isRecordFilterValueValid(defaultValue)) {
    return undefined;
  }

  return {
    id,
    fieldMetadataId,
    label,
    operand: defaultValue.operand,
    value: defaultValue.value,
    displayValue: defaultValue.value,
    type: 'SELECT',
  };
};
