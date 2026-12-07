import { EMPTY_CONDITIONAL_AVAILABILITY_CURRENT_USER_CONTEXT } from '@/conditional-availability/conditional-availability-user-context/constants/EmptyConditionalAvailabilityCurrentUserContext';
import { type FieldsWidgetGroupField } from '@/page-layout/widgets/fields/types/FieldsWidgetGroup';
import { filterFieldsWidgetGroupFieldsByConditionalAvailability } from '@/page-layout/widgets/fields/utils/filterFieldsWidgetGroupFieldsByConditionalAvailability';
import {
  type ConditionalEvaluationNode,
  buildDeviceConditionalEvaluationNode,
} from 'twenty-shared/conditional-evaluation';
import { StandardObjectNameSingular } from 'twenty-shared/types';
import { getMockFieldMetadataItemOrThrow } from '~/testing/utils/getMockFieldMetadataItemOrThrow';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const companyObjectMetadataItem = getMockObjectMetadataItemOrThrow(
  StandardObjectNameSingular.Company,
);

const context = {
  ...EMPTY_CONDITIONAL_AVAILABILITY_CURRENT_USER_CONTEXT,
  device: 'DESKTOP' as const,
  selectedRecords: [],
};

const makeGroupField = ({
  fieldName,
  conditionalAvailability,
  globalIndex,
}: {
  fieldName: string;
  conditionalAvailability?: ConditionalEvaluationNode;
  globalIndex: number;
}): FieldsWidgetGroupField => ({
  fieldMetadataItem: getMockFieldMetadataItemOrThrow({
    objectMetadataItem: companyObjectMetadataItem,
    fieldName,
  }),
  position: globalIndex,
  isVisible: false,
  globalIndex,
  conditionalAvailability,
});

describe('filterFieldsWidgetGroupFieldsByConditionalAvailability', () => {
  it('should drop fields whose rule is false and renumber the rest', () => {
    const result = filterFieldsWidgetGroupFieldsByConditionalAvailability({
      groupFields: [
        makeGroupField({
          fieldName: 'domainName',
          conditionalAvailability:
            buildDeviceConditionalEvaluationNode('MOBILE'),
          globalIndex: 0,
        }),
        makeGroupField({ fieldName: 'employees', globalIndex: 1 }),
      ],
      context,
      fields: [],
    });

    expect(
      result.map((groupField) => [
        groupField.fieldMetadataItem.name,
        groupField.globalIndex,
      ]),
    ).toEqual([['employees', 0]]);
  });
});
