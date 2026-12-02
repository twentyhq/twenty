import {
  buildAllFlatEntityMaps,
  MEMBER_USER_WORKSPACE_ID,
  PRIVATE_AGENT,
  PRIVATE_VIEW,
  PRIVATE_WORKFLOW,
  SHARED_AGENT,
  SHARED_VIEW,
} from 'src/engine/core-modules/application/application-manifest/utils/__tests__/private-metadata-flat-entities.test-util';
import { type RawAuthContext } from 'src/engine/core-modules/auth/types/raw-auth-context.type';
import { buildApiKeyAuthContext } from 'src/engine/core-modules/auth/utils/build-api-key-auth-context.util';
import { buildSystemAuthContext } from 'src/engine/core-modules/auth/utils/build-system-auth-context.util';
import { buildUserAuthContext } from 'src/engine/core-modules/auth/utils/build-user-auth-context.util';
import { getHiddenPrivatableUniversalIdentifiers } from 'src/engine/permissions/metadata-permissions/utils/get-hidden-privatable-universal-identifiers.util';

const workspace = { id: 'workspace-1' } as NonNullable<
  RawAuthContext['workspace']
>;

const buildMemberAuthContext = (userWorkspaceId: string) =>
  buildUserAuthContext({
    workspace,
    userWorkspaceId,
    user: { id: 'user-1' } as NonNullable<RawAuthContext['user']>,
    workspaceMemberId: 'workspace-member-1',
    workspaceMember: { id: 'workspace-member-1' } as NonNullable<
      RawAuthContext['workspaceMember']
    >,
    userSessionVariant: 'standard',
  });

const FLAT_ENTITY_MAPS = buildAllFlatEntityMaps({
  views: [SHARED_VIEW, PRIVATE_VIEW],
  agents: [SHARED_AGENT, PRIVATE_AGENT],
  workflows: [PRIVATE_WORKFLOW],
});

const ALL_PRIVATE_HIDDEN = {
  view: new Set([PRIVATE_VIEW.universalIdentifier]),
  agent: new Set([PRIVATE_AGENT.universalIdentifier]),
  workflow: new Set([PRIVATE_WORKFLOW.universalIdentifier]),
};

const NOTHING_HIDDEN = {
  view: new Set(),
  agent: new Set(),
  workflow: new Set(),
};

describe('getHiddenPrivatableUniversalIdentifiers', () => {
  it('hides every private entity when there is no caller', () => {
    expect(
      getHiddenPrivatableUniversalIdentifiers({
        flatEntityMaps: FLAT_ENTITY_MAPS,
        authContext: null,
      }),
    ).toEqual(ALL_PRIVATE_HIDDEN);
  });

  it('hides another member private entities but not the caller own', () => {
    expect(
      getHiddenPrivatableUniversalIdentifiers({
        flatEntityMaps: FLAT_ENTITY_MAPS,
        authContext: buildMemberAuthContext('another-member-user-workspace-id'),
      }),
    ).toEqual(ALL_PRIVATE_HIDDEN);
    expect(
      getHiddenPrivatableUniversalIdentifiers({
        flatEntityMaps: FLAT_ENTITY_MAPS,
        authContext: buildMemberAuthContext(MEMBER_USER_WORKSPACE_ID),
      }),
    ).toEqual(NOTHING_HIDDEN);
  });

  it('hides every private entity from an API key', () => {
    expect(
      getHiddenPrivatableUniversalIdentifiers({
        flatEntityMaps: FLAT_ENTITY_MAPS,
        authContext: buildApiKeyAuthContext({
          workspace,
          apiKey: { id: 'api-key-1' } as NonNullable<RawAuthContext['apiKey']>,
        }),
      }),
    ).toEqual(ALL_PRIVATE_HIDDEN);
  });

  it('hides nothing from the system', () => {
    expect(
      getHiddenPrivatableUniversalIdentifiers({
        flatEntityMaps: FLAT_ENTITY_MAPS,
        authContext: buildSystemAuthContext({ workspace }),
      }),
    ).toEqual(NOTHING_HIDDEN);
  });

  it('returns empty sets for maps that were not loaded', () => {
    expect(
      getHiddenPrivatableUniversalIdentifiers({
        flatEntityMaps: {},
        authContext: null,
      }),
    ).toEqual(NOTHING_HIDDEN);
  });
});
