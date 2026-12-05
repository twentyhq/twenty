import { FieldMetadataType } from 'twenty-shared/types';
import {
  instantFilterValueSchema,
  isDefined,
  plainDateFilterValueSchema,
} from 'twenty-shared/utils';
import {
  type PageLayoutFilterDefaultValue,
  ViewFilterOperand,
} from '~/generated-metadata/graphql';

export const convertDashboardDateFilterValueForField = ({
  operand,
  value,
  fieldType,
  timeZone,
}: PageLayoutFilterDefaultValue & {
  fieldType: FieldMetadataType;
  timeZone: string;
}): string | undefined => {
  if (
    operand !== ViewFilterOperand.IS_AFTER &&
    operand !== ViewFilterOperand.IS_BEFORE
  ) {
    return value;
  }

  const instant = instantFilterValueSchema.safeParse(value).data;

  if (fieldType === FieldMetadataType.DATE_TIME && !isDefined(instant)) {
    return plainDateFilterValueSchema
      .safeParse(value)
      .data?.toZonedDateTime(timeZone)
      .toInstant()
      .toString();
  }

  if (fieldType === FieldMetadataType.DATE && isDefined(instant)) {
    return instant.toZonedDateTimeISO(timeZone).toPlainDate().toString();
  }

  return value;
};
