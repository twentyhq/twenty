import { isValidSkillName } from '@/ai/utils/is-valid-skill-name.util';

describe('isValidSkillName', () => {
  it.each(['meeting-prep', 'a', 'workflow-building', 'step-2', '42'])(
    'accepts %s',
    (name) => {
      expect(isValidSkillName(name)).toBe(true);
    },
  );

  it.each([
    '',
    'meetingPrep',
    'meeting_prep',
    'meeting--prep',
    '-meeting',
    'meeting-',
    'réunion',
    'a'.repeat(65),
  ])('rejects %j', (name) => {
    expect(isValidSkillName(name)).toBe(false);
  });

  it('accepts a 64 character name', () => {
    expect(isValidSkillName('a'.repeat(64))).toBe(true);
  });
});
