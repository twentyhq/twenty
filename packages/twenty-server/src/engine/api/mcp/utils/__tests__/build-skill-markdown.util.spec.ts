import { buildSkillMarkdown } from 'src/engine/api/mcp/utils/build-skill-markdown.util';

describe('buildSkillMarkdown', () => {
  it('should put the name and description in the frontmatter, then the content', () => {
    expect(
      buildSkillMarkdown({
        name: 'deal-review',
        label: 'Deal Review',
        description: 'Use when reviewing an opportunity',
        content: '# Deal Review\n\nCheck the stage.',
      }),
    ).toBe(
      [
        '---',
        'name: "deal-review"',
        'description: "Use when reviewing an opportunity"',
        '---',
        '',
        '# Deal Review\n\nCheck the stage.',
        '',
      ].join('\n'),
    );
  });

  it('should fall back to the label when the skill has no description', () => {
    expect(
      buildSkillMarkdown({
        name: 'deal-review',
        label: 'Deal Review',
        description: null,
        content: 'Body',
      }),
    ).toContain('description: "Deal Review"');
  });

  it('should escape a description that would break YAML', () => {
    expect(
      buildSkillMarkdown({
        name: 'deal-review',
        label: 'Deal Review',
        description: 'Stages: "won"\n# not a comment',
        content: 'Body',
      }),
    ).toContain('description: "Stages: \\"won\\"\\n# not a comment"');
  });
});
