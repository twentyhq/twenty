import { buildSettingsFormAiSystemPrompt } from 'src/engine/metadata-modules/ai/ai-settings-form/utils/build-settings-form-ai-system-prompt.util';

describe('buildSettingsFormAiSystemPrompt', () => {
  it('should say that changes wait for the Save button', () => {
    const prompt = buildSettingsFormAiSystemPrompt({ isAutoSaved: false });

    expect(prompt).toContain("the form's own Save button");
    expect(prompt).toContain('Fill every editable field');
  });

  it('should keep to the request on a form that saves by itself', () => {
    const prompt = buildSettingsFormAiSystemPrompt({ isAutoSaved: true });

    expect(prompt).toContain('This form has no Save button');
    expect(prompt).toContain('Change only what the person asks for');
    expect(prompt).not.toContain('Fill every editable field');
  });
});
