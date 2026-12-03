import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';

import { buildStandardSkillContentUpdate } from 'src/database/commands/upgrade-version-command/2-67/utils/build-standard-skill-content-update.util';
import { type FlatSkill } from 'src/engine/metadata-modules/flat-skill/types/flat-skill.type';
import { STANDARD_SKILL } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-skill.constant';

const WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER =
  '20202020-3333-4333-8333-333333333333';
const STALE_CONTENT = '- **Steps**: CREATE_RECORD, SEND_EMAIL, CODE';
const STANDARD_CONTENT =
  '- **Steps**: CREATE_RECORD, SEND_EMAIL, DRAFT_EMAIL, CODE';

const buildSkill = (content: string): FlatSkill => ({
  id: 'skill-id',
  universalIdentifier: STANDARD_SKILL['workflow-building'].universalIdentifier,
  name: 'workflow-building',
  label: 'Workflow Building',
  icon: 'IconSettingsAutomation',
  description: null,
  content,
  isSystem: false,
  isActive: false,
  overrides: {
    [WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER]: {
      content: 'edited by the workspace',
    },
  },
  workspaceId: '20202020-1111-4111-8111-111111111111',
  applicationId: '20202020-2222-4222-8222-222222222222',
  applicationUniversalIdentifier:
    TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
});

describe('buildStandardSkillContentUpdate', () => {
  it('replaces only the content of a stale skill', () => {
    expect(
      buildStandardSkillContentUpdate({
        skill: buildSkill(STALE_CONTENT),
        standardContent: STANDARD_CONTENT,
      }),
    ).toEqual(buildSkill(STANDARD_CONTENT));
  });

  it('leaves a skill whose content is already current', () => {
    expect(
      buildStandardSkillContentUpdate({
        skill: buildSkill(STANDARD_CONTENT),
        standardContent: STANDARD_CONTENT,
      }),
    ).toBeUndefined();
  });
});
