import { buildSkillSettingsFormAiIntegration } from '~/pages/settings/ai/utils/buildSkillSettingsFormAiIntegration';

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
  buildSkillSettingsFormAiIntegration({
    values: {
      label: 'Renewals',
      icon: 'IconBook',
      description: '',
      content,
    },
    onUpdate,
  });

describe('buildSkillSettingsFormAiIntegration', () => {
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
