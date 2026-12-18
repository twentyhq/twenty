import { getSettingsFormAiValidationErrors } from '@/settings-form-ai/utils/getSettingsFormAiValidationErrors';

describe('getSettingsFormAiValidationErrors', () => {
  it('should list the fields with a message and skip the others', () => {
    expect(
      getSettingsFormAiValidationErrors({
        options: { type: 'custom', message: 'Options must be unique' },
        settings: { decimals: { type: 'too_big', message: 'Too big' } },
        name: { type: 'custom', message: '' },
      }),
    ).toEqual([{ field: 'options', message: 'Options must be unique' }]);
  });
});
