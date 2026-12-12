import { buildAvailableSkillName } from 'src/database/commands/upgrade-version-command/2-70/utils/build-available-skill-name.util';
import { isValidSkillName } from 'src/database/commands/upgrade-version-command/2-70/utils/is-valid-skill-name.util';

const NO_TAKEN_NAMES = new Set<string>();

describe('buildAvailableSkillName', () => {
  it.each([
    ['meetingPrep', 'meeting-prep'],
    ['leadScoringV2', 'lead-scoring-v2'],
    ['Lead Scoring', 'lead-scoring'],
    ['lead_scoring', 'lead-scoring'],
    ['réunionClient', 'reunion-client'],
  ])('converts %j to %j', (name, expectedName) => {
    expect(
      buildAvailableSkillName({ name, label: '', takenNames: NO_TAKEN_NAMES }),
    ).toBe(expectedName);
  });

  it('falls back to the label, then to a generic name', () => {
    expect(
      buildAvailableSkillName({
        name: '---',
        label: 'Meeting Prep',
        takenNames: NO_TAKEN_NAMES,
      }),
    ).toBe('meeting-prep');
    expect(
      buildAvailableSkillName({
        name: '---',
        label: '!!!',
        takenNames: NO_TAKEN_NAMES,
      }),
    ).toBe('skill');
  });

  it('adds the first free numeric suffix when the name is taken', () => {
    expect(
      buildAvailableSkillName({
        name: 'meetingPrep',
        label: '',
        takenNames: new Set(['meeting-prep', 'meeting-prep-2']),
      }),
    ).toBe('meeting-prep-3');
  });

  it('keeps a suffixed long name within the length limit', () => {
    const longName = 'a'.repeat(70);

    const availableName = buildAvailableSkillName({
      name: longName,
      label: '',
      takenNames: new Set(['a'.repeat(64)]),
    });

    expect(availableName).toBe(`${'a'.repeat(62)}-2`);
    expect(isValidSkillName(availableName)).toBe(true);
  });
});
