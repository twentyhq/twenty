import { omitComputedOnReadFields } from '@/validation-rules/utils/omitComputedOnReadFields';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const company = getMockObjectMetadataItemOrThrow('company');

describe('omitComputedOnReadFields', () => {
  it('should only leave out formulas computed on read', () => {
    const [onReadField, onSaveField, ...otherFields] = company.fields;

    const { fields } = omitComputedOnReadFields({
      ...company,
      fields: [
        {
          ...onReadField,
          formula: { expression: 'employees * 2', evaluation: 'QUERY_TIME' },
        },
        {
          ...onSaveField,
          formula: { expression: 'employees * 2', evaluation: 'WRITE_TIME' },
        },
        ...otherFields,
      ],
    });

    expect(fields.map(({ name }) => name)).toEqual(
      [onSaveField, ...otherFields].map(({ name }) => name),
    );
  });
});
