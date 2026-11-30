import { type AiChatFormContextField } from '@/ai-chat/types/AiChatFormContext';
import { buildAiChatFormContext } from '@/ai-chat/utils/buildAiChatFormContext';

const buildField = (
  overrides: Partial<AiChatFormContextField> = {},
): AiChatFormContextField => ({
  name: 'expression',
  label: 'Condition',
  value: 'amount > 0',
  isChanged: false,
  ...overrides,
});

describe('buildAiChatFormContext', () => {
  it('sends nothing for a form that was neither changed nor focused', () => {
    expect(
      buildAiChatFormContext({
        formId: 'form',
        registration: { label: 'Form', readFields: () => [buildField()] },
      }),
    ).toBeNull();
  });

  it('sends the declared fields of a changed form with its resource', () => {
    const fieldWithExtraProperty = {
      ...buildField({ isChanged: true }),
      internalNote: 'private',
    };

    expect(
      buildAiChatFormContext({
        formId: 'form',
        registration: {
          label: 'Form',
          resource: { type: 'validationRule', id: 'rule-id' },
          readFields: () => [
            fieldWithExtraProperty,
            buildField({ name: 'message', label: 'Message', value: '' }),
          ],
        },
      }),
    ).toEqual({
      id: 'form',
      label: 'Form',
      resource: { type: 'validationRule', id: 'rule-id' },
      fields: [
        buildField({ isChanged: true }),
        buildField({ name: 'message', label: 'Message', value: '' }),
      ],
    });
  });

  it('sends an unchanged form once one of its fields was focused', () => {
    expect(
      buildAiChatFormContext({
        formId: 'form',
        registration: {
          label: 'Form',
          readFields: () => [buildField()],
          lastFocusedFieldName: 'expression',
        },
      }),
    ).toEqual({
      id: 'form',
      label: 'Form',
      fields: [buildField()],
      lastFocusedFieldName: 'expression',
    });
  });

  it('ignores a focused field the form does not expose', () => {
    expect(
      buildAiChatFormContext({
        formId: 'form',
        registration: {
          label: 'Form',
          readFields: () => [buildField()],
          lastFocusedFieldName: 'name',
        },
      }),
    ).toBeNull();
  });

  it('caps the number of fields and the value length', () => {
    const formContext = buildAiChatFormContext({
      formId: 'form',
      registration: {
        label: 'Form',
        readFields: () =>
          Array.from({ length: 15 }, (_, index) =>
            buildField({
              name: `field${index}`,
              value: 'a'.repeat(5000),
              isChanged: true,
            }),
          ),
      },
    });

    expect(formContext?.fields).toHaveLength(10);
    expect(formContext?.fields[0].value).toHaveLength(2000);
  });
});
