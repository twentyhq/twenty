import { EMPTY_CONDITIONAL_AVAILABILITY_CURRENT_USER_CONTEXT } from '@/conditional-availability/conditional-availability-user-context/constants/EmptyConditionalAvailabilityCurrentUserContext';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { type FieldsWidgetGroup } from '@/page-layout/widgets/fields/types/FieldsWidgetGroup';
import { filterFieldsWidgetGroupsByConditionalAvailability } from '@/page-layout/widgets/fields/utils/filterFieldsWidgetGroupsByConditionalAvailability';
import { buildDeviceConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';

const context = {
  ...EMPTY_CONDITIONAL_AVAILABILITY_CURRENT_USER_CONTEXT,
  device: 'DESKTOP' as const,
  selectedRecords: [],
};

const makeField = (
  id: string,
  overrides: Partial<FieldsWidgetGroup['fields'][number]> = {},
): FieldsWidgetGroup['fields'][number] => ({
  fieldMetadataItem: { id } as FieldMetadataItem,
  position: 0,
  isVisible: true,
  globalIndex: 0,
  ...overrides,
});

const makeGroup = (
  id: string,
  fields: FieldsWidgetGroup['fields'],
): FieldsWidgetGroup => ({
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
        makeGroup('general', [
          makeField('name'),
          makeField('phone', { conditionalAvailability: mobileOnly }),
          makeField('email', { globalIndex: 2 }),
        ]),
        makeGroup('mobile', [
          makeField('address', { conditionalAvailability: mobileOnly }),
        ]),
      ],
      context,
      fields: [],
    });

    expect(
      result.map((group) => ({
        id: group.id,
        fields: group.fields.map((field) => [
          field.fieldMetadataItem.id,
          field.globalIndex,
        ]),
      })),
    ).toEqual([
      {
        id: 'general',
        fields: [
          ['name', 0],
          ['email', 1],
        ],
      },
    ]);
  });
});
