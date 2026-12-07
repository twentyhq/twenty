import { EMPTY_CONDITIONAL_AVAILABILITY_CURRENT_USER_CONTEXT } from '@/conditional-availability/conditional-availability-user-context/constants/EmptyConditionalAvailabilityCurrentUserContext';
import {
  type FieldsWidgetGroup,
  type FieldsWidgetGroupField,
} from '@/page-layout/widgets/fields/types/FieldsWidgetGroup';
import { filterFieldsWidgetGroupsByConditionalAvailability } from '@/page-layout/widgets/fields/utils/filterFieldsWidgetGroupsByConditionalAvailability';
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

const makeField = ({
  fieldName,
  conditionalAvailability,
  globalIndex = 0,
}: {
  fieldName: string;
  conditionalAvailability?: ConditionalEvaluationNode;
  globalIndex?: number;
}): FieldsWidgetGroupField => ({
  fieldMetadataItem: getMockFieldMetadataItemOrThrow({
    objectMetadataItem: companyObjectMetadataItem,
    fieldName,
  }),
  position: 0,
  isVisible: true,
  globalIndex,
  conditionalAvailability,
});

const makeGroup = ({
  id,
  fields,
}: {
  id: string;
  fields: FieldsWidgetGroupField[];
}): FieldsWidgetGroup => ({
  id,
  name: id,
  position: 0,
  isVisible: true,
  isCollapsedByDefault: false,
  fields,
});

describe('filterFieldsWidgetGroupsByConditionalAvailability', () => {
  it('should drop fields whose rule is false and groups left empty', () => {
    const mobileOnly = buildDeviceConditionalEvaluationNode('MOBILE');

    const result = filterFieldsWidgetGroupsByConditionalAvailability({
      groups: [
        makeGroup({
          id: 'general',
          fields: [
            makeField({ fieldName: 'name' }),
            makeField({
              fieldName: 'domainName',
              conditionalAvailability: mobileOnly,
            }),
            makeField({ fieldName: 'employees', globalIndex: 2 }),
          ],
        }),
        makeGroup({
          id: 'mobile',
          fields: [
            makeField({
              fieldName: 'address',
              conditionalAvailability: mobileOnly,
            }),
          ],
        }),
      ],
      context,
      fields: [],
    });

    expect(
      result.map((group) => ({
        id: group.id,
        fields: group.fields.map((field) => [
          field.fieldMetadataItem.name,
          field.globalIndex,
        ]),
      })),
    ).toEqual([
      {
        id: 'general',
        fields: [
          ['name', 0],
          ['employees', 1],
        ],
      },
    ]);
  });
});
