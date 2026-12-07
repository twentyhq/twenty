import { defineSkill } from '@/sdk/define/skills/define-skill';

const VALID_SKILL_CONFIG = {
  universalIdentifier: '5d0c6a5e-61a4-4c5e-9a43-2cbb4f3a7d10',
  name: 'meeting-prep',
  label: 'Meeting Prep',
  content: 'Prepare the meeting from the account history.',
};

describe('defineSkill', () => {
  it('should accept a valid skill config', () => {
    const result = defineSkill(VALID_SKILL_CONFIG);

    expect(result.success).toBe(true);
    expect(result.errors).toEqual([]);
  });

  it.each(['meetingPrep', 'meeting_prep', 'Meeting Prep'])(
    'should error when the name is %j',
    (name) => {
      const result = defineSkill({ ...VALID_SKILL_CONFIG, name });

      expect(result.success).toBe(false);
      expect(result.errors).toEqual([
        `Skill name "${name}" must be lowercase letters, digits and single hyphens, up to 64 characters`,
      ]);
    },
  );

  it('should error when the name is missing', () => {
    const result = defineSkill({ ...VALID_SKILL_CONFIG, name: '' });

    expect(result.errors).toEqual(['Skill must have a name']);
  });
});
