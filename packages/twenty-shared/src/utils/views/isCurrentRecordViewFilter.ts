import { jsonRelationFilterValueSchema } from '@/utils/filter/utils/validation-schemas/jsonRelationFilterValueSchema';

export const isCurrentRecordViewFilter = ({ value }: { value: string }) =>
  jsonRelationFilterValueSchema.safeParse(value).data
    ?.isCurrentRecordSelected ?? false;
