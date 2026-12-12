import { buildStandardSkillContentUpdates } from 'src/database/commands/upgrade-version-command/2-72/utils/build-standard-skill-content-updates.util';

const buildFlatSkill = (
  overrides: Partial<{ id: string; universalIdentifier: string; content: string }>,
) => ({
  id: 'skill-id',
  universalIdentifier: 'view-building-uid',
  content: 'old content',
  ...overrides,
});

describe('buildStandardSkillContentUpdates', () => {
  it('should update only the skills whose content differs from the standard', () => {
    const outdatedSkill = buildFlatSkill({});
    const upToDateSkill = buildFlatSkill({
      id: 'other-id',
      universalIdentifier: 'dashboard-building-uid',
      content: 'current content',
    });

    expect(
      buildStandardSkillContentUpdates({
        existingFlatSkillMaps: {
          byUniversalIdentifier: {
            'view-building-uid': outdatedSkill,
            'dashboard-building-uid': upToDateSkill,
          },
        },
        standardContentByUniversalIdentifier: {
          'view-building-uid': 'new content',
          'dashboard-building-uid': 'current content',
        },
      }),
    ).toEqual([{ ...outdatedSkill, content: 'new content' }]);
  });

  it('should skip a standard skill the workspace does not have', () => {
    expect(
      buildStandardSkillContentUpdates({
        existingFlatSkillMaps: { byUniversalIdentifier: {} },
        standardContentByUniversalIdentifier: {
          'view-building-uid': 'new content',
        },
      }),
    ).toEqual([]);
  });
});
