import { assistantSystemPromptPreviewQueryFactory } from 'test/integration/graphql/suites/settings-permissions/utils/assistant-system-prompt-preview-query-factory.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';

type SystemPromptSection = { title: string; content: string };

const getSystemPromptSections = async (): Promise<SystemPromptSection[]> => {
  const response = await makeMetadataApiRequest(
    assistantSystemPromptPreviewQueryFactory(),
  );

  expect(response.body.errors).toBeUndefined();

  return response.body.data.getAiSystemPromptPreview.sections;
};

describe('AI chat workspace schema', () => {
  it('should describe the queryable objects and their fields in the system prompt', async () => {
    const sections = await getSystemPromptSections();
    const titles = sections.map(({ title }) => title);
    const schema = sections.find(({ title }) => title === 'Workspace Schema');

    expect(schema?.content).toMatch(
      /- person \(People, label field name\): [^\n]*company → company/,
    );
    expect(schema?.content).toMatch(/- company \([^\n]*people → person\[\]/);
    expect(schema?.content).toMatch(/- Also queryable: [^\n]*workspaceMember/);
    expect(titles.indexOf('Workspace Schema')).toBeLessThan(
      titles.indexOf('User Context'),
    );
  });
});
