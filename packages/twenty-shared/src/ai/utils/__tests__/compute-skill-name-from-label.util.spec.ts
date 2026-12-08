import { computeSkillNameFromLabel } from '@/ai/utils/compute-skill-name-from-label.util';
import { isValidSkillName } from '@/ai/utils/is-valid-skill-name.util';

describe('computeSkillNameFromLabel', () => {
  it.each([
    ['Meeting Prep', 'meeting-prep'],
    ['meetingPrep', 'meeting-prep'],
    ['  Lead   scoring!! ', 'lead-scoring'],
    ['Réunion d’équipe', 'reunion-d-equipe'],
    ['Step 2: follow up', 'step-2-follow-up'],
    ['OAuth setup', 'oauth-setup'],
    ['already-kebab', 'already-kebab'],
    ['', ''],
    ['!!!', ''],
  ])('turns %j into %j', (label, expectedName) => {
    expect(computeSkillNameFromLabel(label)).toBe(expectedName);
  });

  it('cuts long labels to a valid name', () => {
    const name = computeSkillNameFromLabel(`${'a'.repeat(63)} b`);

    expect(name).toBe('a'.repeat(63));
    expect(isValidSkillName(name)).toBe(true);
  });
});
