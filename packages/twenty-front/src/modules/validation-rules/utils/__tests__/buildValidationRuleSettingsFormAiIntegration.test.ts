import { buildValidationRuleSettingsFormAiIntegration } from '@/validation-rules/utils/buildValidationRuleSettingsFormAiIntegration';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const opportunity = getMockObjectMetadataItemOrThrow('opportunity');

const VALUES = {
  name: 'Big customer deals',
  description: null,
  icon: 'IconListCheck',
  expression: 'amount.amountMicros >',
  message: '',
  errorFieldMetadataId: null,
};

const buildIntegration = ({ isNewRule = true } = {}) =>
  buildValidationRuleSettingsFormAiIntegration({
    isNewRule,
    objectMetadataItem: opportunity,
    values: VALUES,
    validationErrors: [],
    onUpdate: jest.fn(),
  });

describe('buildValidationRuleSettingsFormAiIntegration', () => {
  it('should expose the form fields and their unsaved values', () => {
    const { editableFields, values } = buildIntegration();

    expect(editableFields.map(({ name }) => name)).toEqual([
      'name',
      'description',
      'icon',
      'expression',
      'message',
      'errorFieldMetadataId',
    ]);
    expect(values).toEqual({
      name: 'Big customer deals',
      description: null,
      icon: 'IconListCheck',
      expression: 'amount.amountMicros >',
      message: null,
      errorFieldMetadataId: null,
    });
  });

  it('should offer only the fields the Show on select lists', () => {
    const errorField = buildIntegration().editableFields.find(
      ({ name }) => name === 'errorFieldMetadataId',
    );
    const systemFieldIds = opportunity.fields
      .filter(({ isSystem }) => isSystem)
      .map(({ id }) => id);

    expect(errorField?.options?.length).toBeGreaterThan(0);
    expect(
      errorField?.options?.some(({ value }) => systemFieldIds.includes(value)),
    ).toBe(false);
  });

  it.each([true, false])(
    'should tell the AI whether the rule is new when isNewRule is %s',
    (isNewRule) => {
      expect(buildIntegration({ isNewRule }).context).toMatchObject({
        isNewRule,
      });
    },
  );
});
