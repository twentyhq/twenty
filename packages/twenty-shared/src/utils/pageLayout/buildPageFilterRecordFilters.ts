import { FieldMetadataType } from '@/types/FieldMetadataType';
import { ViewFilterOperand } from '@/types/ViewFilterOperand';
import { isRecordFilterValueValid } from '@/utils/filter/isRecordFilterValueValid';
import { type RecordFilter } from '@/utils/filter/turnRecordFilterGroupIntoGqlOperationFilter';
import {
  instantFilterValueSchema,
  plainDateFilterValueSchema,
} from '@/utils/filter/utils/validation-schemas/filterValueScalarSchemas';
import { isDefined } from '@/utils/validation/isDefined';

// A select page filter offers IS / IS_NOT; multi-select fields express the same match as CONTAINS / DOES_NOT_CONTAIN.
const MULTI_SELECT_OPERAND_BY_SELECT_OPERAND: Partial<
  Record<ViewFilterOperand, ViewFilterOperand>
> = {
  [ViewFilterOperand.IS]: ViewFilterOperand.CONTAINS,
  [ViewFilterOperand.IS_NOT]: ViewFilterOperand.DOES_NOT_CONTAIN,
};

type PageFilterBinding = {
  pageLayoutFilterId: string;
  fieldMetadataId: string;
  relationTargetFieldMetadataId?: string | null;
  fieldType: FieldMetadataType;
};

type PageFilterValue = {
  pageLayoutFilterId: string;
  operand: ViewFilterOperand;
  value: string;
};

export const buildPageFilterRecordFilters = ({
  bindings,
  values,
  timeZone,
}: {
  bindings: PageFilterBinding[];
  values: PageFilterValue[];
  timeZone: string;
}) =>
  bindings.flatMap<Omit<RecordFilter, 'id'>>(
    ({
      pageLayoutFilterId,
      fieldMetadataId,
      relationTargetFieldMetadataId,
      fieldType,
    }) => {
      const pageFilterValue = values.find(
        (value) => value.pageLayoutFilterId === pageLayoutFilterId,
      );

      if (!isDefined(pageFilterValue)) {
        return [];
      }

      const { operand, value } = pageFilterValue;

      if (!isRecordFilterValueValid({ operand, value })) {
        return [];
      }

      if (fieldType === FieldMetadataType.MULTI_SELECT) {
        return [
          {
            fieldMetadataId,
            relationTargetFieldMetadataId,
            operand: MULTI_SELECT_OPERAND_BY_SELECT_OPERAND[operand] ?? operand,
            value,
          },
        ];
      }

      if (
        operand !== ViewFilterOperand.IS_AFTER &&
        operand !== ViewFilterOperand.IS_BEFORE
      ) {
        return [
          { fieldMetadataId, relationTargetFieldMetadataId, operand, value },
        ];
      }

      const instant = instantFilterValueSchema.safeParse(value).data;
      const plainDate = plainDateFilterValueSchema.safeParse(value).data;

      if (isDefined(instant)) {
        return [
          {
            fieldMetadataId,
            relationTargetFieldMetadataId,
            operand,
            value:
              fieldType === FieldMetadataType.DATE
                ? instant.toZonedDateTimeISO(timeZone).toPlainDate().toString()
                : value,
          },
        ];
      }

      if (!isDefined(plainDate)) {
        return [];
      }

      return [
        {
          fieldMetadataId,
          relationTargetFieldMetadataId,
          operand,
          value:
            fieldType === FieldMetadataType.DATE_TIME
              ? plainDate.toZonedDateTime(timeZone).toInstant().toString()
              : value,
        },
      ];
    },
  );
