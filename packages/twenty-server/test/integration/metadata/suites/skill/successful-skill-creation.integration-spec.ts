import { createSkill } from 'test/integration/metadata/suites/skill/utils/create-skill.util';
import { deleteSkill } from 'test/integration/metadata/suites/skill/utils/delete-skill.util';

import { type CreateSkillInput } from 'src/engine/metadata-modules/skill/dtos/create-skill.input';

describe('Skill creation should succeed', () => {
  let createdSkillId: string;

  afterEach(async () => {
    if (createdSkillId) {
      await deleteSkill({
        expectToFail: false,
        input: { id: createdSkillId },
      });
    }
  });

  it('should create a basic custom skill with minimal input', async () => {
    const { data } = await createSkill({
      expectToFail: false,
      input: {
        name: 'test-skill',
        label: 'Test Skill',
        content: 'This is the skill content with instructions',
      },
    });

    createdSkillId = data?.createSkill?.id;

    expect(data.createSkill).toMatchObject({
      id: expect.any(String),
      name: 'test-skill',
      label: 'Test Skill',
      icon: null,
      description: null,
      content: 'This is the skill content with instructions',
      isActive: true,
    });
  });

  it('should create skill with all optional fields', async () => {
    const input = {
      name: 'custom-skill-name',
      label: 'Custom Skill Label',
      icon: 'IconSparkles',
      description: 'A custom skill with all fields specified',
      content: 'Detailed instructions for the skill',
    } as const satisfies CreateSkillInput;

    const { data } = await createSkill({
      expectToFail: false,
      input,
    });

    createdSkillId = data?.createSkill?.id;

    expect(data.createSkill).toMatchObject({
      id: expect.any(String),
      ...input,
      isActive: true,
    });
  });

  it('should sanitize input by trimming whitespace', async () => {
    const { data } = await createSkill({
      expectToFail: false,
      input: {
        name: '  skill-with-spaces  ',
        label: '  Skill With Spaces  ',
        icon: '  IconSparkles  ',
        description: '  Description with spaces  ',
        content: '  Content with spaces  ',
      },
    });

    createdSkillId = data?.createSkill?.id;

    expect(data.createSkill).toMatchObject({
      id: expect.any(String),
      name: 'skill-with-spaces',
      label: 'Skill With Spaces',
      icon: 'IconSparkles',
      description: 'Description with spaces',
      content: 'Content with spaces',
    });
  });

  it('should create skill with long content', async () => {
    const longContent =
      'This is a long content that describes the skill instructions in detail.';

    const { data } = await createSkill({
      expectToFail: false,
      input: {
        name: 'long-content-skill',
        label: 'Long Content Skill',
        content: longContent,
      },
    });

    createdSkillId = data?.createSkill?.id;

    expect(data.createSkill).toMatchObject({
      id: expect.any(String),
      name: 'long-content-skill',
      label: 'Long Content Skill',
      content: longContent,
      isActive: true,
    });
  });

  it('should preserve markdown formatting with newlines in content', async () => {
    const markdownContent = `# Skill Instructions

## Step 1
Do the first thing.

## Step 2
Do the second thing.

- List item 1
- List item 2`;

    const { data } = await createSkill({
      expectToFail: false,
      input: {
        name: 'markdown-skill',
        label: 'Markdown Skill',
        content: markdownContent,
      },
    });

    createdSkillId = data?.createSkill?.id;

    expect(data.createSkill).toMatchObject({
      id: expect.any(String),
      name: 'markdown-skill',
      label: 'Markdown Skill',
      content: markdownContent,
      isActive: true,
    });
  });
});
