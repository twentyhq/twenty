import { createLoadSkillTool } from 'src/engine/core-modules/tool-provider/tools/load-skill.tool';
import { type FlatSkill } from 'src/engine/metadata-modules/flat-skill/types/flat-skill.type';

describe('createLoadSkillTool', () => {
  it('projects canonical skill documents to Markdown', async () => {
    const tool = createLoadSkillTool(
      async () => [
        {
          id: '20202020-aaaa-4d02-bf25-6aeccf7ea419',
          name: 'sales-playbook',
          label: 'Sales playbook',
          content: JSON.stringify({
            type: 'doc',
            attrs: { schemaVersion: 1 },
            content: [
              {
                type: 'paragraph',
                content: [{ type: 'text', text: 'Qualify the account.' }],
              },
            ],
          }),
        } as FlatSkill,
      ],
      async () => [],
    );

    await expect(
      tool.execute({ skillNames: ['sales-playbook'] }),
    ).resolves.toMatchObject({
      skills: [
        {
          name: 'sales-playbook',
          label: 'Sales playbook',
          content: 'Qualify the account.',
        },
      ],
      notFound: [],
    });
  });

  it('reports the names it could not load beside the ones it did', async () => {
    const tool = createLoadSkillTool(
      async () => [
        {
          id: '20202020-aaaa-4d02-bf25-6aeccf7ea419',
          name: 'sales-playbook',
          label: 'Sales playbook',
          content: 'Qualify the account.',
        } as FlatSkill,
      ],
      async () => [],
    );

    await expect(
      tool.execute({ skillNames: ['sales-playbook', 'unknown-skill'] }),
    ).resolves.toMatchObject({
      skills: [{ id: '20202020-aaaa-4d02-bf25-6aeccf7ea419' }],
      notFound: ['unknown-skill'],
    });
  });
});
