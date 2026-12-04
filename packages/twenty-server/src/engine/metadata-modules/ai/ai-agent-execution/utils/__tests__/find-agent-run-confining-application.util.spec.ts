import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { findAgentRunConfiningApplication } from 'src/engine/metadata-modules/ai/ai-agent-execution/utils/find-agent-run-confining-application.util';

const WORKSPACE_ID = 'workspace-id';
const WORKSPACE_CUSTOM_APPLICATION_ID = 'workspace-custom-application-id';
const APPLICATION_ID = 'application-id';

const buildApplication = (
  overrides: Partial<FlatApplication> = {},
): FlatApplication =>
  ({
    id: APPLICATION_ID,
    universalIdentifier: 'application-universal-identifier',
    sourceType: ApplicationRegistrationSourceType.NPM,
    requestedRoleId: 'requested-role-id',
    deletedAt: null,
    ...overrides,
  }) as FlatApplication;

const find = ({
  application,
  hasGrant = false,
}: {
  application?: FlatApplication;
  hasGrant?: boolean;
}) =>
  findAgentRunConfiningApplication({
    applicationId: APPLICATION_ID,
    workspaceId: WORKSPACE_ID,
    workspaceCustomApplicationId: WORKSPACE_CUSTOM_APPLICATION_ID,
    flatApplicationMaps: {
      byId: isDefined(application) ? { [APPLICATION_ID]: application } : {},
    },
    flatRoleTargetByApplicationIdMaps: hasGrant
      ? { [APPLICATION_ID]: { roleId: 'grant-role-id' } }
      : {},
  });

describe('findAgentRunConfiningApplication', () => {
  it.each([
    ['its grant', true],
    ['its requested role when it has no grant', false],
  ])("confines an installed application's agent through %s", (_, hasGrant) => {
    expect(find({ application: buildApplication(), hasGrant })?.id).toBe(
      APPLICATION_ID,
    );
  });

  it.each([
    [
      'the workspace custom application',
      buildApplication({ id: WORKSPACE_CUSTOM_APPLICATION_ID }),
    ],
    [
      'the twenty standard application',
      buildApplication({
        universalIdentifier: TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
      }),
    ],
    ['a deleted application', buildApplication({ deletedAt: new Date() })],
    [
      'an application with no role to confine to',
      buildApplication({ requestedRoleId: null }),
    ],
    ['an application that is gone', undefined],
  ])('leaves an agent of %s as it runs today', (_, application) => {
    expect(find({ application })).toBeUndefined();
  });
});
