import { convertViewFilterValueToString } from '@/utils/filter/utils/convertViewFilterValueToString';
import { jsonRelationFilterValueSchema } from '@/utils/filter/utils/validation-schemas/jsonRelationFilterValueSchema';

export const isCurrentRecordViewFilter = ({ value }: { value: unknown }) =>
  jsonRelationFilterValueSchema.safeParse(convertViewFilterValueToString(value))
    .data?.isCurrentRecordSelected ?? false;
