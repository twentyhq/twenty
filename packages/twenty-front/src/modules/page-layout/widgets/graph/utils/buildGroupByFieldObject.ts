import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { isCompositeFieldType } from '@/object-record/object-filter-dropdown/utils/isCompositeFieldType';
import { isFieldMorphRelation } from '@/object-record/record-field/ui/types/guards/isFieldMorphRelation';
import { isFieldRelation } from '@/object-record/record-field/ui/types/guards/isFieldRelation';
import { GROUP_BY_DATE_GRANULARITY_THAT_REQUIRE_TIME_ZONE } from 'twenty-shared/constants';
import { ObjectRecordGroupByDateGranularity } from 'twenty-shared/types';
import { isDefined, isFieldMetadataDateKind } from 'twenty-shared/utils';
import { doNotTranslate } from 'twenty-shared/i18n';

const GRAPH_DEFAULT_DATE_GRANULARITY = ObjectRecordGroupByDateGranularity.DAY;

export type GroupByFieldObject = Record<
  string,
  boolean | Record<string, string>
>;

type BuildGroupByFieldObjectParams = {
  field: FieldMetadataItem;
  dateGranularity?: ObjectRecordGroupByDateGranularity;
  timeZone?: string;
};

export const buildGroupByFieldObject = ({
  field,
  dateGranularity,
  timeZone,
}: BuildGroupByFieldObjectParams): GroupByFieldObject => {
  const isRelation = isFieldRelation(field) || isFieldMorphRelation(field);
  const isComposite = isCompositeFieldType(field.type);
  const isDateField = isFieldMetadataDateKind(field.type);

  if (isRelation) {
    return { [doNotTranslate(`${field.name}Id`)]: true };
  }

  if (isComposite) {
    throw new Error(
      doNotTranslate(
        `Composite field ${field.name} requires a subfield to be specified`,
      ),
    );
  }

  if (isDateField) {
    const usedDateGranularity =
      dateGranularity ?? GRAPH_DEFAULT_DATE_GRANULARITY;

    const shouldHaveTimeZone =
      GROUP_BY_DATE_GRANULARITY_THAT_REQUIRE_TIME_ZONE.includes(
        usedDateGranularity,
      );

    const timeZoneIsNotProvided = !isDefined(timeZone);

    const result: Record<string, string> = { granularity: usedDateGranularity };

    if (shouldHaveTimeZone) {
      if (timeZoneIsNotProvided) {
        throw new Error(
          doNotTranslate(`Date order by should have a time zone.`),
        );
      } else {
        result.timeZone = timeZone;
      }
    }

    return { [field.name]: result };
  }

  return { [field.name]: true };
};
