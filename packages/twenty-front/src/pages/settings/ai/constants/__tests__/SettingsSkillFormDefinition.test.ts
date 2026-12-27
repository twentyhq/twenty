import { buildSettingsFormAiIntegration } from '@/settings-form-ai/utils/buildSettingsFormAiIntegration';
import { SettingsFormAiFormType } from '~/generated-metadata/graphql';
import { SETTINGS_SKILL_FORM_DEFINITION } from '~/pages/settings/ai/constants/SettingsSkillFormDefinition';
import { type SettingsSkillFormValues } from '~/pages/settings/ai/types/SettingsSkillFormValues';

const CONTENT_DOCUMENT = JSON.stringify({
  type: 'doc',
  content: [
    {
      type: 'heading',
      attrs: { level: 2 },
      content: [{ type: 'text', text: 'Steps' }],
    },
    { type: 'paragraph', content: [{ type: 'text', text: 'Call them.' }] },
  ],
});

const buildIntegration = ({
  content = CONTENT_DOCUMENT,
  onUpdate = jest.fn(),
}: {
  content?: string;
  onUpdate?: jest.Mock;
} = {}) =>
  buildSettingsFormAiIntegration<{ values: SettingsSkillFormValues }>({
    definition: SETTINGS_SKILL_FORM_DEFINITION,
    form: {
      values: {
        label: 'Renewals',
        name: 'renewals',
        icon: 'IconBook',
        description: '',
        content,
        isLabelSyncedWithName: true,
      },
    },
    formType: SettingsFormAiFormType.SKILL,
    examplePrompt: '',
    validationErrors: [],
    context: {},
    onUpdate,
  });

describe('SETTINGS_SKILL_FORM_DEFINITION', () => {
  it('should give the instructions in Markdown', () => {
    expect(buildIntegration().values).toEqual({
      label: 'Renewals',
      icon: 'IconBook',
      description: null,
      content: '## Steps\n\nCall them.',
    });
    expect(buildIntegration({ content: '# Rules' }).values.content).toBe(
      '# Rules',
    );
  });

  it('should clear the description but never the name or the instructions', () => {
    const onUpdate = jest.fn();

    buildIntegration({ onUpdate }).onUpdate({
      label: '',
      description: null,
      content: '',
    });

    expect(onUpdate).toHaveBeenCalledWith({ description: '' });
  });
});
