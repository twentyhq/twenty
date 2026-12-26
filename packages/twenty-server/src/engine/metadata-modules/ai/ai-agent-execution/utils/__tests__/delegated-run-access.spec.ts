import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type AccessLimit } from 'src/engine/core-modules/auth/types/access-limit.schema';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type ResolvedAgentRunPersona } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/resolved-agent-run-persona.type';
import { buildDelegatedRunAuthContext } from 'src/engine/metadata-modules/ai/ai-agent-execution/utils/build-delegated-run-auth-context.util';
import { buildDelegatedRunLimits } from 'src/engine/metadata-modules/ai/ai-agent-execution/utils/build-delegated-run-limits.util';
import { resolveAgentRunAuthContext } from 'src/engine/metadata-modules/ai/ai-agent-execution/utils/resolve-agent-run-auth-context.util';
import { createEmptyRoleIdsByTarget } from 'src/engine/metadata-modules/role-target/utils/create-empty-role-ids-by-target.util';
import {
  type PermissionsPrincipalsRoleMaps,
  resolvePermissionsPrincipalsWithRoles,
} from 'src/engine/permissions/internal/principal/utils/resolve-permissions-principals-with-roles.util';
import { getPermissionsPrincipalsLimitingRoleIds } from 'src/engine/permissions/principal/utils/get-permissions-principals-limiting-role-ids.util';

const APPLICATION = {
  id: 'custom-application-id',
  requestedRoleId: 'application-role',
  sourceType: ApplicationRegistrationSourceType.LOCAL,
  deletedAt: null,
} as FlatApplication;

const buildPersona = (agentId: string): ResolvedAgentRunPersona => ({
  type: 'agent',
  agentId,
  application: APPLICATION,
  instructions: '',
  modelId: 'model-id',
  modelConfiguration: null,
  responseFormat: null,
  promptCacheKey: agentId,
  permissions: { scope: null, explicitObjectGrants: {} },
});

const buildRoleMaps = (
  agentRoleIds: Record<string, string[]>,
): PermissionsPrincipalsRoleMaps => ({
  roleIdsByTarget: {
    ...createEmptyRoleIdsByTarget(),
    apiKeyId: { 'api-key-id': ['api-key-role'] },
    workflowId: { 'workflow-id': ['workflow-role'] },
    agentId: agentRoleIds,
  },
  flatApplicationMaps: { byId: { [APPLICATION.id]: APPLICATION } },
  workspaceCustomApplicationId: 'custom-application-id',
});

const ROLE_MAPS = buildRoleMaps({
  'parent-agent': ['parent-agent-role'],
  'delegated-agent': ['delegated-agent-role'],
});

// the same steps a delegation takes: the parent's run hands over its limits, and the delegated run
// is built from the parent's caller, those limits and its own agent
const resolveDelegatedRunPrincipals = ({
  parentCallerAuthContext,
  roleMaps = ROLE_MAPS,
}: {
  parentCallerAuthContext: WorkspaceAuthContext;
  roleMaps?: PermissionsPrincipalsRoleMaps;
}) => {
  const parentRunAuthContext = resolveAgentRunAuthContext({
    persona: buildPersona('parent-agent'),
    authContext: parentCallerAuthContext,
  });
  const delegatedRunAuthContext = resolveAgentRunAuthContext({
    persona: buildPersona('delegated-agent'),
    authContext: buildDelegatedRunAuthContext({
      parentCallerAuthContext,
      limits: buildDelegatedRunLimits(parentRunAuthContext!),
    }),
  });

  return {
    parent: resolvePermissionsPrincipalsWithRoles({
      authContext: parentRunAuthContext as never,
      roleMaps,
      runtimeLimitingRoles: [],
    }),
    delegated: resolvePermissionsPrincipalsWithRoles({
      authContext: delegatedRunAuthContext as never,
      roleMaps,
      runtimeLimitingRoles: [],
    }),
  };
};

const API_KEY_CALLER = {
  type: 'apiKey',
  workspace: { id: 'workspace-id' },
  apiKey: { id: 'api-key-id' },
} as WorkspaceAuthContext;

const WORKFLOW_CALLER = {
  type: 'application',
  workspace: { id: 'workspace-id' },
  application: APPLICATION,
  workflowId: 'workflow-id',
} as WorkspaceAuthContext;

const INHERITED_LIMIT: AccessLimit = { type: 'agent', agentId: 'outer-agent' };

describe('the access of a delegated run', () => {
  it.each([
    ['an API key', API_KEY_CALLER],
    ['a workflow', WORKFLOW_CALLER],
  ])(
    'keeps the caller and every limit of a parent started by %s, and adds its own agent',
    (_caller, parentCallerAuthContext) => {
      const { parent, delegated } = resolveDelegatedRunPrincipals({
        parentCallerAuthContext,
      });

      expect(delegated?.mainPrincipal).toEqual(parent?.mainPrincipal);
      expect(getPermissionsPrincipalsLimitingRoleIds(delegated!)).toEqual(
        expect.arrayContaining([
          ...getPermissionsPrincipalsLimitingRoleIds(parent!),
          'delegated-agent-role',
        ]),
      );
    },
  );

  it('keeps the limits its parent inherited from its own caller', () => {
    const { delegated } = resolveDelegatedRunPrincipals({
      parentCallerAuthContext: {
        ...API_KEY_CALLER,
        limits: [INHERITED_LIMIT],
      } as WorkspaceAuthContext,
      roleMaps: buildRoleMaps({
        'parent-agent': ['parent-agent-role'],
        'delegated-agent': ['delegated-agent-role'],
        'outer-agent': ['outer-agent-role'],
      }),
    });

    expect(getPermissionsPrincipalsLimitingRoleIds(delegated!)).toEqual(
      expect.arrayContaining(['outer-agent-role', 'parent-agent-role']),
    );
  });

  it('is denied everything once its parent agent has no role, rather than acting without that limit', () => {
    const { delegated } = resolveDelegatedRunPrincipals({
      parentCallerAuthContext: API_KEY_CALLER,
      roleMaps: buildRoleMaps({ 'delegated-agent': ['delegated-agent-role'] }),
    });

    expect(delegated).toBeUndefined();
  });

  it('cannot lose a limit to a caller that comes back without it', () => {
    const limits: AccessLimit[] = [
      INHERITED_LIMIT,
      { type: 'agent', agentId: 'parent-agent' },
    ];

    expect(
      buildDelegatedRunAuthContext({
        parentCallerAuthContext: API_KEY_CALLER,
        limits,
      }),
    ).toMatchObject({ limits });
  });

  it('refuses an auth context no run can act with', () => {
    expect(() =>
      buildDelegatedRunAuthContext({
        parentCallerAuthContext: { type: 'system' } as WorkspaceAuthContext,
        limits: [],
      }),
    ).toThrow('An agent cannot run with a system auth context');
  });
});
