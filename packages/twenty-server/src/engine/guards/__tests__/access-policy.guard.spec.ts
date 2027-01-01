import { type ExecutionContext, ForbiddenException } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { buildExecutionContextMock } from 'test/utils/build-execution-context-mock.util';

import {
  ItemPermissionFlag,
  PermissionFlagType,
  SystemPermissionFlag,
} from 'twenty-shared/constants';
import { type RoleAccess } from 'twenty-shared/application';
import { FeatureFlagKey } from 'twenty-shared/types';
import { WorkspaceActivationStatus } from 'twenty-shared/workspace';

import { createEmptyRoleIdsByTarget } from 'src/engine/metadata-modules/role-target/utils/create-empty-role-ids-by-target.util';
import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { JwtTokenTypeEnum } from 'src/engine/core-modules/auth/types/jwt-token-type.enum';
import { FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';
import {
  ErrorCode,
  ForbiddenError,
} from 'src/engine/core-modules/graphql/utils/graphql-errors.util';
import {
  runGuardedFieldQuery,
  runGuardedQuery,
  runGuardedRestRequest,
} from 'src/engine/guards/__tests__/run-guarded-query.test-util';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';
import { AUTH_PRINCIPAL_REFUSED_MESSAGE } from 'src/engine/guards/constants/auth-principal-refused-message.constant';
import { type AccessPolicy } from 'src/engine/guards/types/access-policy.type';
import { type AuthPrincipalGuardConfig } from 'src/engine/guards/types/auth-principal-guard-config.type';
import { AccessPolicyService } from 'src/engine/guards/access-policy/access-policy.service';
import {
  PermissionsException,
  PermissionsExceptionCode,
} from 'src/engine/permissions/permissions.exception';
import { ItemAccessService } from 'src/engine/permissions/metadata-permissions/services/item-access.service';
import { MetadataVisibilityService } from 'src/engine/permissions/metadata-permissions/services/metadata-visibility.service';
import { SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';
import { PermissionsGraphqlApiExceptionFilter } from 'src/engine/permissions/utils/permissions-graphql-api-exception.filter';
import { PrincipalPermissionsReadService } from 'src/engine/permissions/principal-permissions-read.service';
import { ApplicationGrantRoleLookupService } from 'src/engine/core-modules/application/application-grant-role-lookup/services/application-grant-role-lookup.service';
import { CoreEntityCacheService } from 'src/engine/core-entity-cache/services/core-entity-cache.service';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const user = { id: 'user-id' };
const workspace = { id: 'workspace-id' };
const activeWorkspace = {
  ...workspace,
  activationStatus: WorkspaceActivationStatus.ACTIVE,
};
const oauthClient = {
  id: 'oauth-client-id',
  sourceType: ApplicationRegistrationSourceType.OAUTH_ONLY,
};
const installedApplication = {
  id: 'application-id',
  sourceType: ApplicationRegistrationSourceType.NPM,
};
const apiKey = { id: 'api-key-id' };
const workspaceImpersonationContext = {
  impersonatorUserWorkspaceId: 'impersonator-user-workspace-id',
  impersonatedUserWorkspaceId: 'impersonated-user-workspace-id',
  level: 'workspace',
};
const serverImpersonationContext = {
  ...workspaceImpersonationContext,
  level: 'server',
};

const REQUEST_BY_PRINCIPAL_VARIANT = {
  'userSession.standard': {
    user,
    workspace,
    tokenType: JwtTokenTypeEnum.ACCESS,
  },
  'userSession.serverImpersonated': {
    user,
    workspace,
    tokenType: JwtTokenTypeEnum.ACCESS,
    impersonationContext: serverImpersonationContext,
  },
  'userSession.workspaceImpersonated': {
    user,
    workspace,
    tokenType: JwtTokenTypeEnum.ACCESS,
    impersonationContext: workspaceImpersonationContext,
  },
  'userSession.playground': {
    user,
    workspace,
    tokenType: JwtTokenTypeEnum.PLAYGROUND,
  },
  'userSession.workspaceAgnostic': {
    user,
    tokenType: JwtTokenTypeEnum.WORKSPACE_AGNOSTIC,
  },
  apiKey: {
    apiKey,
    workspace,
    tokenType: JwtTokenTypeEnum.API_KEY,
  },
  'oauthClient.withUser': {
    application: oauthClient,
    user,
    workspace,
    tokenType: JwtTokenTypeEnum.APPLICATION_ACCESS,
  },
  'oauthClient.withoutUser': {
    application: oauthClient,
    workspace,
    tokenType: JwtTokenTypeEnum.APPLICATION_ACCESS,
  },
  'application.withUser': {
    application: installedApplication,
    user,
    workspace,
    tokenType: JwtTokenTypeEnum.APPLICATION_ACCESS,
  },
  'application.withoutUser': {
    application: installedApplication,
    workspace,
    tokenType: JwtTokenTypeEnum.APPLICATION_ACCESS,
  },
};

type PrincipalVariantName = keyof typeof REQUEST_BY_PRINCIPAL_VARIANT;

const ALL_PRINCIPAL_VARIANT_NAMES = Object.keys(
  REQUEST_BY_PRINCIPAL_VARIANT,
) as PrincipalVariantName[];

const REFUSE_EVERY_PRINCIPAL: AuthPrincipalGuardConfig = {
  userSession: false,
  apiKey: false,
  oauthClient: false,
  application: false,
};

const ACCEPT_EVERY_PRINCIPAL: AuthPrincipalGuardConfig = {
  userSession: true,
  apiKey: true,
  oauthClient: true,
  application: true,
};

const PRINCIPAL_CASES: {
  name: string;
  authPrincipals: AuthPrincipalGuardConfig;
  acceptedPrincipalVariantNames: PrincipalVariantName[];
}[] = [
  {
    name: 'every kind refused',
    authPrincipals: REFUSE_EVERY_PRINCIPAL,
    acceptedPrincipalVariantNames: [],
  },
  {
    name: 'every kind accepted',
    authPrincipals: ACCEPT_EVERY_PRINCIPAL,
    acceptedPrincipalVariantNames: ALL_PRINCIPAL_VARIANT_NAMES,
  },
  {
    name: 'userSession: true',
    authPrincipals: { ...REFUSE_EVERY_PRINCIPAL, userSession: true },
    acceptedPrincipalVariantNames: [
      'userSession.standard',
      'userSession.serverImpersonated',
      'userSession.workspaceImpersonated',
      'userSession.playground',
      'userSession.workspaceAgnostic',
    ],
  },
  {
    name: 'userSession: false',
    authPrincipals: { ...ACCEPT_EVERY_PRINCIPAL, userSession: false },
    acceptedPrincipalVariantNames: [
      'apiKey',
      'oauthClient.withUser',
      'oauthClient.withoutUser',
      'application.withUser',
      'application.withoutUser',
    ],
  },
  {
    name: 'userSession standard only',
    authPrincipals: {
      ...REFUSE_EVERY_PRINCIPAL,
      userSession: {
        standard: true,
        impersonated: false,
        playground: false,
        workspaceAgnostic: false,
      },
    },
    acceptedPrincipalVariantNames: ['userSession.standard'],
  },
  {
    name: 'userSession impersonated only',
    authPrincipals: {
      ...REFUSE_EVERY_PRINCIPAL,
      userSession: {
        standard: false,
        impersonated: true,
        playground: false,
        workspaceAgnostic: false,
      },
    },
    acceptedPrincipalVariantNames: [
      'userSession.serverImpersonated',
      'userSession.workspaceImpersonated',
    ],
  },
  {
    name: 'userSession server-level impersonation only',
    authPrincipals: {
      ...REFUSE_EVERY_PRINCIPAL,
      userSession: {
        standard: false,
        impersonated: { server: true, workspace: false },
        playground: false,
        workspaceAgnostic: false,
      },
    },
    acceptedPrincipalVariantNames: ['userSession.serverImpersonated'],
  },
  {
    name: 'userSession workspace-level impersonation only',
    authPrincipals: {
      ...REFUSE_EVERY_PRINCIPAL,
      userSession: {
        standard: false,
        impersonated: { server: false, workspace: true },
        playground: false,
        workspaceAgnostic: false,
      },
    },
    acceptedPrincipalVariantNames: ['userSession.workspaceImpersonated'],
  },
  {
    name: 'userSession playground only',
    authPrincipals: {
      ...REFUSE_EVERY_PRINCIPAL,
      userSession: {
        standard: false,
        impersonated: false,
        playground: true,
        workspaceAgnostic: false,
      },
    },
    acceptedPrincipalVariantNames: ['userSession.playground'],
  },
  {
    name: 'userSession workspaceAgnostic only',
    authPrincipals: {
      ...REFUSE_EVERY_PRINCIPAL,
      userSession: {
        standard: false,
        impersonated: false,
        playground: false,
        workspaceAgnostic: true,
      },
    },
    acceptedPrincipalVariantNames: ['userSession.workspaceAgnostic'],
  },
  {
    name: 'apiKey: true',
    authPrincipals: { ...REFUSE_EVERY_PRINCIPAL, apiKey: true },
    acceptedPrincipalVariantNames: ['apiKey'],
  },
  {
    name: 'apiKey: false',
    authPrincipals: { ...ACCEPT_EVERY_PRINCIPAL, apiKey: false },
    acceptedPrincipalVariantNames: ALL_PRINCIPAL_VARIANT_NAMES.filter(
      (principalVariantName) => principalVariantName !== 'apiKey',
    ),
  },
  {
    name: 'oauthClient: true',
    authPrincipals: { ...REFUSE_EVERY_PRINCIPAL, oauthClient: true },
    acceptedPrincipalVariantNames: [
      'oauthClient.withUser',
      'oauthClient.withoutUser',
    ],
  },
  {
    name: 'oauthClient: false',
    authPrincipals: { ...ACCEPT_EVERY_PRINCIPAL, oauthClient: false },
    acceptedPrincipalVariantNames: ALL_PRINCIPAL_VARIANT_NAMES.filter(
      (principalVariantName) => !principalVariantName.startsWith('oauthClient'),
    ),
  },
  {
    name: 'oauthClient withUser only',
    authPrincipals: {
      ...REFUSE_EVERY_PRINCIPAL,
      oauthClient: { withUser: true, withoutUser: false },
    },
    acceptedPrincipalVariantNames: ['oauthClient.withUser'],
  },
  {
    name: 'oauthClient withoutUser only',
    authPrincipals: {
      ...REFUSE_EVERY_PRINCIPAL,
      oauthClient: { withUser: false, withoutUser: true },
    },
    acceptedPrincipalVariantNames: ['oauthClient.withoutUser'],
  },
  {
    name: 'application: true',
    authPrincipals: { ...REFUSE_EVERY_PRINCIPAL, application: true },
    acceptedPrincipalVariantNames: [
      'application.withUser',
      'application.withoutUser',
    ],
  },
  {
    name: 'application: false',
    authPrincipals: { ...ACCEPT_EVERY_PRINCIPAL, application: false },
    acceptedPrincipalVariantNames: ALL_PRINCIPAL_VARIANT_NAMES.filter(
      (principalVariantName) => !principalVariantName.startsWith('application'),
    ),
  },
  {
    name: 'application withUser only',
    authPrincipals: {
      ...REFUSE_EVERY_PRINCIPAL,
      application: { withUser: true, withoutUser: false },
    },
    acceptedPrincipalVariantNames: ['application.withUser'],
  },
  {
    name: 'application withoutUser only',
    authPrincipals: {
      ...REFUSE_EVERY_PRINCIPAL,
      application: { withUser: false, withoutUser: true },
    },
    acceptedPrincipalVariantNames: ['application.withoutUser'],
  },
  {
    name: 'every principal carrying a user',
    authPrincipals: {
      userSession: true,
      apiKey: false,
      oauthClient: { withUser: true, withoutUser: false },
      application: { withUser: true, withoutUser: false },
    },
    acceptedPrincipalVariantNames: [
      'userSession.standard',
      'userSession.serverImpersonated',
      'userSession.workspaceImpersonated',
      'userSession.playground',
      'userSession.workspaceAgnostic',
      'oauthClient.withUser',
      'application.withUser',
    ],
  },
  {
    name: 'workspace sessions that are not impersonated',
    authPrincipals: {
      userSession: {
        standard: true,
        impersonated: false,
        playground: true,
        workspaceAgnostic: false,
      },
      apiKey: false,
      oauthClient: false,
      application: false,
    },
    acceptedPrincipalVariantNames: [
      'userSession.standard',
      'userSession.playground',
    ],
  },
];

const buildHttpContext = (request: unknown): ExecutionContext =>
  buildExecutionContextMock({ request });

const buildAccessPolicyService = (
  itemAccessService = {} as ItemAccessService,
  featureFlagService = {} as FeatureFlagService,
): AccessPolicyService =>
  new AccessPolicyService(itemAccessService, featureFlagService);

const buildSharedItemsProvider = (universalIdentifiers: string[]) => ({
  provide: MetadataVisibilityService,
  useValue: {
    findUniversalIdentifiersSharedWithCaller: async () =>
      new Set(universalIdentifiers),
  },
});

const buildAccessPolicyServiceWithMocks = async ({
  settingPermissionsService,
  featureFlagService = {},
  sharedUniversalIdentifiers = [],
}: {
  settingPermissionsService: object;
  featureFlagService?: object;
  sharedUniversalIdentifiers?: string[];
}): Promise<AccessPolicyService> => {
  const module = await Test.createTestingModule({
    providers: [
      AccessPolicyService,
      ItemAccessService,
      buildSharedItemsProvider(sharedUniversalIdentifiers),
      {
        provide: SettingPermissionsService,
        useValue: {
          isPermissionFlagWithinLimits: async () => true,
          ...settingPermissionsService,
        },
      },
      { provide: FeatureFlagService, useValue: featureFlagService },
    ],
  }).compile();

  return module.get(AccessPolicyService);
};

const buildPrincipalOnlyPolicy = (
  authPrincipals: AuthPrincipalGuardConfig,
): AccessPolicy => ({ authPrincipals, requiredPermissionFlags: [] });

const canActivateOverHttp = async (
  accessPolicy: AccessPolicy,
  request: unknown,
  accessPolicyService = buildAccessPolicyService(),
): Promise<boolean> => {
  const Guard = AccessPolicyGuard(accessPolicy);

  return (await new Guard(accessPolicyService).canActivate(
    buildHttpContext(request),
  )) as boolean;
};

const isAcceptedOverHttp = async (
  authPrincipals: AuthPrincipalGuardConfig,
  request: unknown,
): Promise<boolean> => {
  try {
    return await canActivateOverHttp(
      buildPrincipalOnlyPolicy(authPrincipals),
      request,
    );
  } catch (error) {
    if (error instanceof ForbiddenException) {
      return false;
    }

    throw error;
  }
};

const ACCESS_POLICY_SERVICE_PROVIDER = {
  provide: AccessPolicyService,
  useValue: buildAccessPolicyService(),
};

describe('AccessPolicyGuard', () => {
  describe('principals', () => {
    describe.each(PRINCIPAL_CASES)(
      'with $name',
      ({ authPrincipals, acceptedPrincipalVariantNames }) => {
        it.each(
          ALL_PRINCIPAL_VARIANT_NAMES.map((principalVariantName) => ({
            principalVariantName,
            decision: acceptedPrincipalVariantNames.includes(
              principalVariantName,
            )
              ? 'accept'
              : 'refuse',
          })),
        )(
          'should $decision $principalVariantName',
          async ({ principalVariantName, decision }) => {
            expect(
              await isAcceptedOverHttp(
                authPrincipals,
                REQUEST_BY_PRINCIPAL_VARIANT[principalVariantName],
              ),
            ).toBe(decision === 'accept');
          },
        );
      },
    );

    it.each(['application.withUser', 'application.withoutUser'] as const)(
      'should refuse an %s token bound to an agent unless the endpoint accepts agent tokens',
      async (principalVariantName) => {
        const agentTokenRequest = {
          ...REQUEST_BY_PRINCIPAL_VARIANT[principalVariantName],
          agentId: 'agent-id',
        };

        expect(
          await isAcceptedOverHttp(ACCEPT_EVERY_PRINCIPAL, agentTokenRequest),
        ).toBe(false);
        expect(
          await isAcceptedOverHttp(
            {
              ...ACCEPT_EVERY_PRINCIPAL,
              application: {
                withUser: true,
                withoutUser: true,
                withAgent: true,
              },
            },
            agentTokenRequest,
          ),
        ).toBe(true);
      },
    );

    it('should refuse a token bound to an agent when its user variant is refused', async () => {
      expect(
        await isAcceptedOverHttp(
          {
            ...REFUSE_EVERY_PRINCIPAL,
            application: {
              withUser: false,
              withoutUser: true,
              withAgent: true,
            },
          },
          {
            ...REQUEST_BY_PRINCIPAL_VARIANT['application.withUser'],
            agentId: 'agent-id',
          },
        ),
      ).toBe(false);
    });

    it.each([
      {
        name: 'a token type that is not a session',
        tokenType: JwtTokenTypeEnum.FILE,
      },
      { name: 'a token type that never resolved', tokenType: undefined },
    ])('should refuse a user carried by $name', async ({ tokenType }) => {
      expect(
        await isAcceptedOverHttp(ACCEPT_EVERY_PRINCIPAL, {
          user,
          workspace,
          tokenType,
        }),
      ).toBe(false);
    });

    it.each([
      {
        name: 'an API key token that also carries a user',
        request: {
          apiKey,
          user,
          workspace,
          tokenType: JwtTokenTypeEnum.API_KEY,
        },
      },
      {
        name: 'an API key token that also carries an application',
        request: {
          apiKey,
          application: installedApplication,
          workspace,
          tokenType: JwtTokenTypeEnum.API_KEY,
        },
      },
      {
        name: 'an API key token that also carries an agent',
        request: {
          apiKey,
          agentId: 'agent-id',
          workspace,
          tokenType: JwtTokenTypeEnum.API_KEY,
        },
      },
      {
        name: 'an API key token without an API key',
        request: { workspace, tokenType: JwtTokenTypeEnum.API_KEY },
      },
      {
        name: 'an API key without a token type',
        request: { apiKey, workspace, tokenType: undefined },
      },
      {
        name: 'an application token without an application',
        request: {
          user,
          workspace,
          tokenType: JwtTokenTypeEnum.APPLICATION_ACCESS,
        },
      },
      {
        name: 'an application token that also carries an API key',
        request: {
          application: installedApplication,
          apiKey,
          workspace,
          tokenType: JwtTokenTypeEnum.APPLICATION_ACCESS,
        },
      },
      {
        name: 'an OAuth client token that also carries an agent',
        request: {
          application: oauthClient,
          user,
          agentId: 'agent-id',
          workspace,
          tokenType: JwtTokenTypeEnum.APPLICATION_ACCESS,
        },
      },
      {
        name: 'an application token that carries an impersonation',
        request: {
          application: installedApplication,
          user,
          workspace,
          tokenType: JwtTokenTypeEnum.APPLICATION_ACCESS,
          impersonationContext: workspaceImpersonationContext,
        },
      },
      {
        name: 'an application without a token type',
        request: {
          application: installedApplication,
          workspace,
          tokenType: undefined,
        },
      },
      {
        name: 'a session token that also carries an application',
        request: {
          user,
          application: installedApplication,
          workspace,
          tokenType: JwtTokenTypeEnum.ACCESS,
        },
      },
      {
        name: 'a session token that also carries an API key',
        request: {
          user,
          apiKey,
          workspace,
          tokenType: JwtTokenTypeEnum.ACCESS,
        },
      },
      {
        name: 'a session token that also carries an agent',
        request: {
          user,
          agentId: 'agent-id',
          workspace,
          tokenType: JwtTokenTypeEnum.ACCESS,
        },
      },
      {
        name: 'a session token without a user',
        request: { workspace, tokenType: JwtTokenTypeEnum.ACCESS },
      },
      {
        name: 'a playground token that also carries an application',
        request: {
          user,
          application: oauthClient,
          workspace,
          tokenType: JwtTokenTypeEnum.PLAYGROUND,
        },
      },
      {
        name: 'a playground token that carries an impersonation',
        request: {
          user,
          workspace,
          tokenType: JwtTokenTypeEnum.PLAYGROUND,
          impersonationContext: workspaceImpersonationContext,
        },
      },
      {
        name: 'a workspace-agnostic token that also carries an API key',
        request: {
          user,
          apiKey,
          tokenType: JwtTokenTypeEnum.WORKSPACE_AGNOSTIC,
        },
      },
      {
        name: 'a workspace-agnostic token that carries an impersonation',
        request: {
          user,
          tokenType: JwtTokenTypeEnum.WORKSPACE_AGNOSTIC,
          impersonationContext: workspaceImpersonationContext,
        },
      },
    ])('should refuse $name', async ({ request }) => {
      expect(await isAcceptedOverHttp(ACCEPT_EVERY_PRINCIPAL, request)).toBe(
        false,
      );
    });

    it('should treat a session as impersonated only when both ids are set', async () => {
      expect(
        await isAcceptedOverHttp(
          {
            ...REFUSE_EVERY_PRINCIPAL,
            userSession: {
              standard: true,
              impersonated: false,
              playground: false,
              workspaceAgnostic: false,
            },
          },
          {
            user,
            workspace,
            tokenType: JwtTokenTypeEnum.ACCESS,
            impersonationContext: {
              impersonatorUserWorkspaceId: 'impersonator-user-workspace-id',
            },
          },
        ),
      ).toBe(true);
    });

    it('should refuse when there is no request on the context', async () => {
      expect(await isAcceptedOverHttp(ACCEPT_EVERY_PRINCIPAL, undefined)).toBe(
        false,
      );
    });
  });

  describe('over GraphQL', () => {
    it('should let an accepted principal through', async () => {
      const result = await runGuardedQuery({
        guard: AccessPolicyGuard(
          buildPrincipalOnlyPolicy({
            ...REFUSE_EVERY_PRINCIPAL,
            userSession: true,
          }),
        ),
        request: REQUEST_BY_PRINCIPAL_VARIANT['userSession.standard'],
        providers: [ACCESS_POLICY_SERVICE_PROVIDER],
      });

      expect(result.errors).toBeUndefined();
      expect(result.data?.guardedQuery).toBe('ok');
    });

    it('should refuse with FORBIDDEN', async () => {
      const result = await runGuardedQuery({
        guard: AccessPolicyGuard(
          buildPrincipalOnlyPolicy({
            ...REFUSE_EVERY_PRINCIPAL,
            userSession: true,
          }),
        ),
        request: REQUEST_BY_PRINCIPAL_VARIANT.apiKey,
        providers: [ACCESS_POLICY_SERVICE_PROVIDER],
      });

      expect(result.errors).toHaveLength(1);
      expect(result.errors?.[0]?.message).toBe(AUTH_PRINCIPAL_REFUSED_MESSAGE);
      expect(result.errors?.[0]?.originalError).toBeInstanceOf(
        ForbiddenException,
      );
    });

    it('should report a request without credentials as UNAUTHENTICATED', async () => {
      const result = await runGuardedQuery({
        guard: AccessPolicyGuard(
          buildPrincipalOnlyPolicy(ACCEPT_EVERY_PRINCIPAL),
        ),
        request: { workspace },
        providers: [ACCESS_POLICY_SERVICE_PROVIDER],
      });

      expect(result.errors).toHaveLength(1);
      expect(result.errors?.[0]?.extensions?.code).toBe(
        ErrorCode.UNAUTHENTICATED,
      );
    });
  });

  describe('on a GraphQL field resolver', () => {
    const USER_SESSIONS_ONLY_GUARD = AccessPolicyGuard(
      buildPrincipalOnlyPolicy({
        ...REFUSE_EVERY_PRINCIPAL,
        userSession: true,
      }),
    );

    it('should let an accepted principal resolve the field', async () => {
      const result = await runGuardedFieldQuery({
        guard: USER_SESSIONS_ONLY_GUARD,
        request: REQUEST_BY_PRINCIPAL_VARIANT['userSession.standard'],
        providers: [ACCESS_POLICY_SERVICE_PROVIDER],
      });

      expect(result.errors).toBeUndefined();
      expect(result.data?.parent).toEqual({
        id: 'parent-id',
        guardedField: 'ok',
      });
    });

    it('should refuse a principal the same way as on a root operation', async () => {
      const query = {
        guard: USER_SESSIONS_ONLY_GUARD,
        request: REQUEST_BY_PRINCIPAL_VARIANT.apiKey,
        providers: [ACCESS_POLICY_SERVICE_PROVIDER],
      };

      const fieldResult = await runGuardedFieldQuery(query);
      const rootResult = await runGuardedQuery(query);

      const fieldError = fieldResult.errors?.[0];
      const rootError = rootResult.errors?.[0];

      expect(fieldResult.errors).toHaveLength(1);
      expect(fieldError?.path).toEqual(['parent', 'guardedField']);
      expect(fieldError?.message).toBe(AUTH_PRINCIPAL_REFUSED_MESSAGE);
      expect(fieldError?.originalError).toBeInstanceOf(ForbiddenException);
      expect(rootError?.originalError).toBeInstanceOf(ForbiddenException);
      expect(fieldError?.message).toBe(rootError?.message);
      expect(fieldError?.extensions).toEqual(rootError?.extensions);
    });

    it('should report a request without credentials as UNAUTHENTICATED', async () => {
      const result = await runGuardedFieldQuery({
        guard: AccessPolicyGuard(
          buildPrincipalOnlyPolicy(ACCEPT_EVERY_PRINCIPAL),
        ),
        request: { workspace },
        providers: [ACCESS_POLICY_SERVICE_PROVIDER],
      });

      expect(result.errors).toHaveLength(1);
      expect(result.errors?.[0]?.extensions?.code).toBe(
        ErrorCode.UNAUTHENTICATED,
      );
    });

    it('should turn a missing permission flag into the FORBIDDEN error a root operation gets from its filter', async () => {
      const guard = AccessPolicyGuard({
        authPrincipals: ACCEPT_EVERY_PRINCIPAL,
        requiredPermissionFlags: [PermissionFlagType.WORKSPACE],
      });
      const providers = [
        {
          provide: AccessPolicyService,
          useValue: await buildAccessPolicyServiceWithMocks({
            settingPermissionsService: {
              hasPermissionFlag: jest.fn().mockResolvedValue(false),
            },
          }),
        },
        { provide: APP_FILTER, useClass: PermissionsGraphqlApiExceptionFilter },
      ];
      const request = {
        user,
        workspace: activeWorkspace,
        userWorkspaceId: 'user-workspace-id',
        tokenType: JwtTokenTypeEnum.ACCESS,
      };

      const fieldResult = await runGuardedFieldQuery({
        guard,
        request,
        providers,
      });
      const rootResult = await runGuardedQuery({ guard, request, providers });

      const fieldError = fieldResult.errors?.[0];
      const rootError = rootResult.errors?.[0];

      expect(fieldError?.originalError).toBeInstanceOf(ForbiddenError);
      expect(fieldError?.extensions).toMatchObject({
        code: ErrorCode.FORBIDDEN,
        subCode: PermissionsExceptionCode.PERMISSION_DENIED,
      });
      expect(rootError?.originalError).toBeInstanceOf(ForbiddenError);
      expect(fieldError?.message).toBe(rootError?.message);
      expect(fieldError?.extensions).toEqual(rootError?.extensions);
    });
  });

  describe('over REST', () => {
    it('should let an accepted principal through', async () => {
      const response = await runGuardedRestRequest({
        guard: AccessPolicyGuard(
          buildPrincipalOnlyPolicy({ ...REFUSE_EVERY_PRINCIPAL, apiKey: true }),
        ),
        request: REQUEST_BY_PRINCIPAL_VARIANT.apiKey,
        providers: [ACCESS_POLICY_SERVICE_PROVIDER],
      });

      expect(response.status).toBe(200);
      expect(response.text).toBe('ok');
    });

    it('should refuse with a 403', async () => {
      const response = await runGuardedRestRequest({
        guard: AccessPolicyGuard(
          buildPrincipalOnlyPolicy({
            ...REFUSE_EVERY_PRINCIPAL,
            userSession: true,
          }),
        ),
        request: REQUEST_BY_PRINCIPAL_VARIANT.apiKey,
        providers: [ACCESS_POLICY_SERVICE_PROVIDER],
      });

      expect(response.status).toBe(403);
      expect(response.body.message).toBe(AUTH_PRINCIPAL_REFUSED_MESSAGE);
    });

    it('should refuse a request without credentials with a 403', async () => {
      const response = await runGuardedRestRequest({
        guard: AccessPolicyGuard(
          buildPrincipalOnlyPolicy(ACCEPT_EVERY_PRINCIPAL),
        ),
        request: {},
        providers: [ACCESS_POLICY_SERVICE_PROVIDER],
      });

      expect(response.status).toBe(403);
      expect(response.body.message).toBe(AUTH_PRINCIPAL_REFUSED_MESSAGE);
    });
  });

  describe('permission flags', () => {
    let mockSettingPermissionsService: {
      hasPermissionFlag: jest.Mock;
    };
    let sessionRequest: Record<string, unknown>;

    beforeEach(() => {
      mockSettingPermissionsService = {
        hasPermissionFlag: jest.fn(),
      };
      sessionRequest = {
        user,
        workspace: activeWorkspace,
        userWorkspaceId: 'user-workspace-id',
        tokenType: JwtTokenTypeEnum.ACCESS,
      };
    });

    const canActivateSession = async () =>
      canActivateOverHttp(
        {
          authPrincipals: ACCEPT_EVERY_PRINCIPAL,
          requiredPermissionFlags: [PermissionFlagType.WORKSPACE],
        },
        sessionRequest,
        await buildAccessPolicyServiceWithMocks({
          settingPermissionsService: mockSettingPermissionsService,
        }),
      );

    it.each([
      WorkspaceActivationStatus.PENDING_CREATION,
      WorkspaceActivationStatus.ONGOING_CREATION,
    ])(
      'should bypass the permission check while the workspace is %s',
      async (activationStatus) => {
        sessionRequest.workspace = { ...activeWorkspace, activationStatus };

        await expect(canActivateSession()).resolves.toBe(true);
        expect(
          mockSettingPermissionsService.hasPermissionFlag,
        ).not.toHaveBeenCalled();
      },
    );

    it('should refuse a caller the policy does not accept before looking up its permissions', async () => {
      await expect(
        canActivateOverHttp(
          {
            authPrincipals: { ...REFUSE_EVERY_PRINCIPAL, userSession: true },
            requiredPermissionFlags: [PermissionFlagType.WORKSPACE],
          },
          REQUEST_BY_PRINCIPAL_VARIANT.apiKey,
          await buildAccessPolicyServiceWithMocks({
            settingPermissionsService: mockSettingPermissionsService,
          }),
        ),
      ).rejects.toThrow(AUTH_PRINCIPAL_REFUSED_MESSAGE);
      expect(
        mockSettingPermissionsService.hasPermissionFlag,
      ).not.toHaveBeenCalled();
    });

    it('should let the caller through when it has the permission flag', async () => {
      mockSettingPermissionsService.hasPermissionFlag.mockResolvedValue(true);

      await expect(canActivateSession()).resolves.toBe(true);
      expect(
        mockSettingPermissionsService.hasPermissionFlag,
      ).toHaveBeenCalledTimes(1);
      expect(
        mockSettingPermissionsService.hasPermissionFlag,
      ).toHaveBeenCalledWith({
        authContext: expect.objectContaining({
          type: 'pendingActivationUser',
          userWorkspaceId: 'user-workspace-id',
        }),
        permissionFlag: PermissionFlagType.WORKSPACE,
      });
    });

    it('should throw PermissionsException when the caller lacks the permission flag', async () => {
      mockSettingPermissionsService.hasPermissionFlag.mockResolvedValue(false);

      await expect(canActivateSession()).rejects.toThrow(PermissionsException);
    });

    describe('when the caller only holds the flag on one shared item', () => {
      const canActivateWithOneSharedItem = async (
        policy: Pick<AccessPolicy, 'acceptsPermissionOnOneItem'>,
      ) =>
        canActivateOverHttp(
          {
            authPrincipals: ACCEPT_EVERY_PRINCIPAL,
            requiredPermissionFlags: [ItemPermissionFlag.WORKFLOW_UPDATE],
            ...policy,
          },
          sessionRequest,
          await buildAccessPolicyServiceWithMocks({
            settingPermissionsService: { hasPermissionFlag: async () => false },
            sharedUniversalIdentifiers: ['shared-workflow'],
          }),
        );

      it('should refuse by default', async () => {
        await expect(canActivateWithOneSharedItem({})).rejects.toThrow(
          PermissionsException,
        );
      });

      it('should let the caller reach an endpoint that checks the item', async () => {
        await expect(
          canActivateWithOneSharedItem({ acceptsPermissionOnOneItem: true }),
        ).resolves.toBe(true);
      });
    });
  });

  describe('feature flags', () => {
    let mockSettingPermissionsService: {
      hasPermissionFlag: jest.Mock;
    };
    let mockFeatureFlagService: { getWorkspaceFeatureFlagsMap: jest.Mock };

    beforeEach(() => {
      mockSettingPermissionsService = {
        hasPermissionFlag: jest.fn().mockResolvedValue(true),
      };
      mockFeatureFlagService = { getWorkspaceFeatureFlagsMap: jest.fn() };
    });

    const canActivateWithPolicy = async (accessPolicy: AccessPolicy) =>
      canActivateOverHttp(
        accessPolicy,
        {
          user,
          workspace: activeWorkspace,
          userWorkspaceId: 'user-workspace-id',
          tokenType: JwtTokenTypeEnum.ACCESS,
        },
        await buildAccessPolicyServiceWithMocks({
          settingPermissionsService: mockSettingPermissionsService,
          featureFlagService: mockFeatureFlagService,
        }),
      );

    const FLAGGED_POLICY: AccessPolicy = {
      authPrincipals: ACCEPT_EVERY_PRINCIPAL,
      requiredPermissionFlags: [PermissionFlagType.WORKFLOWS],
      requiredFeatureFlags: [FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED],
    };

    it('should let the caller through when the workspace has the feature flag', async () => {
      mockFeatureFlagService.getWorkspaceFeatureFlagsMap.mockResolvedValue({
        [FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED]: true,
      });

      await expect(canActivateWithPolicy(FLAGGED_POLICY)).resolves.toBe(true);
      expect(
        mockFeatureFlagService.getWorkspaceFeatureFlagsMap,
      ).toHaveBeenCalledWith('workspace-id');
    });

    it('should refuse before looking up permissions when the workspace lacks the feature flag', async () => {
      mockFeatureFlagService.getWorkspaceFeatureFlagsMap.mockResolvedValue({
        [FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED]: false,
      });

      await expect(canActivateWithPolicy(FLAGGED_POLICY)).rejects.toThrow(
        new ForbiddenException(
          `Feature flag "${FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED}" is not enabled for this workspace`,
        ),
      );
      expect(
        mockSettingPermissionsService.hasPermissionFlag,
      ).not.toHaveBeenCalled();
    });

    it('should not load feature flags for a policy that requires none', async () => {
      await expect(
        canActivateWithPolicy({
          authPrincipals: ACCEPT_EVERY_PRINCIPAL,
          requiredPermissionFlags: [PermissionFlagType.WORKFLOWS],
        }),
      ).resolves.toBe(true);
      expect(
        mockFeatureFlagService.getWorkspaceFeatureFlagsMap,
      ).not.toHaveBeenCalled();
    });
  });

  describe('permission flags with an application-only token', () => {
    let mockWorkspaceCacheService: { getOrRecompute: jest.Mock };
    let accessPolicyService: AccessPolicyService;

    const buildRoleAccess = ({
      canUpdateAllSettings,
      permissionFlagUniversalIdentifiers,
    }: Pick<
      RoleAccess,
      'canUpdateAllSettings' | 'permissionFlagUniversalIdentifiers'
    >): RoleAccess => ({
      canUpdateAllSettings,
      canAccessAllTools: false,
      canAccessAllApplications: false,
      permissionFlagUniversalIdentifiers,
      applicationAccessByUniversalIdentifier: {},
    });

    const mockCache = ({
      requestedRoleId,
      canUpdateAllSettings = false,
      isLayoutsFlagAssigned = false,
      canAgentRoleUpdateAllSettings = false,
    }: {
      requestedRoleId: string | null;
      canUpdateAllSettings?: boolean;
      isLayoutsFlagAssigned?: boolean;
      canAgentRoleUpdateAllSettings?: boolean;
    }) =>
      mockWorkspaceCacheService.getOrRecompute.mockResolvedValue({
        roleIdsByTarget: {
          ...createEmptyRoleIdsByTarget(),
          agentId: { 'agent-id': ['agent-role-id'] },
          targetApplicationId: { 'application-id': ['role-id'] },
        },
        flatApplicationMaps: {
          byId: {
            'application-id': {
              id: 'application-id',
              requestedRoleId,
              deletedAt: null,
            },
          },
          idByUniversalIdentifier: {},
        },
        flatRoleMaps: {
          byUniversalIdentifier: {
            'role-universal-identifier': {
              id: 'role-id',
              canUpdateAllSettings,
              canAccessAllTools: false,
              rolePermissionFlagIds: isLayoutsFlagAssigned
                ? ['role-permission-flag-id']
                : [],
            },
            'agent-role-universal-identifier': {
              id: 'agent-role-id',
              canUpdateAllSettings: canAgentRoleUpdateAllSettings,
              canAccessAllTools: false,
              rolePermissionFlagIds: [],
            },
          },
          universalIdentifierById: {
            'role-id': 'role-universal-identifier',
            'agent-role-id': 'agent-role-universal-identifier',
          },
        },
        flatRolePermissionFlagMaps: {
          byUniversalIdentifier: {
            'role-permission-flag-universal-identifier': {
              id: 'role-permission-flag-id',
              permissionFlagUniversalIdentifier:
                SystemPermissionFlag[PermissionFlagType.LAYOUTS],
            },
          },
          universalIdentifierById: {
            'role-permission-flag-id':
              'role-permission-flag-universal-identifier',
          },
        },
        rolesAccess: {
          'role-id': buildRoleAccess({
            canUpdateAllSettings,
            permissionFlagUniversalIdentifiers: isLayoutsFlagAssigned
              ? [SystemPermissionFlag[PermissionFlagType.LAYOUTS]]
              : [],
          }),
          'agent-role-id': buildRoleAccess({
            canUpdateAllSettings: canAgentRoleUpdateAllSettings,
            permissionFlagUniversalIdentifiers: [],
          }),
        },
      });

    beforeEach(async () => {
      mockWorkspaceCacheService = { getOrRecompute: jest.fn() };

      const module = await Test.createTestingModule({
        providers: [
          ItemAccessService,
          buildSharedItemsProvider([]),
          SettingPermissionsService,
          PrincipalPermissionsReadService,
          ApplicationGrantRoleLookupService,
          {
            provide: WorkspaceCacheService,
            useValue: mockWorkspaceCacheService,
          },
          {
            provide: CoreEntityCacheService,
            useValue: { get: jest.fn().mockResolvedValue(activeWorkspace) },
          },
          {
            provide: getRepositoryToken(WorkspaceEntity),
            useValue: { findOne: jest.fn() },
          },
        ],
      }).compile();

      accessPolicyService = buildAccessPolicyService(
        module.get(ItemAccessService),
      );
    });

    const canActivateApplication = ({
      applicationId = 'application-id',
      agentId,
    }: { applicationId?: string; agentId?: string } = {}) =>
      canActivateOverHttp(
        {
          authPrincipals: {
            ...ACCEPT_EVERY_PRINCIPAL,
            application: { withUser: true, withoutUser: true, withAgent: true },
          },
          requiredPermissionFlags: [PermissionFlagType.LAYOUTS],
        },
        {
          application: { ...installedApplication, id: applicationId },
          agentId,
          workspace: activeWorkspace,
          tokenType: JwtTokenTypeEnum.APPLICATION_ACCESS,
        },
        accessPolicyService,
      );

    it('should deny with PERMISSION_DENIED when the application has no default role', async () => {
      mockCache({ requestedRoleId: null });

      await expect(canActivateApplication()).rejects.toMatchObject({
        code: PermissionsExceptionCode.PERMISSION_DENIED,
      });
    });

    it('should allow when the default role of the application grants the setting', async () => {
      mockCache({ requestedRoleId: 'role-id', canUpdateAllSettings: true });

      await expect(canActivateApplication()).resolves.toBe(true);
    });

    it('should allow when the setting is assigned to the default role of the application', async () => {
      mockCache({
        requestedRoleId: 'role-id',
        canUpdateAllSettings: false,
        isLayoutsFlagAssigned: true,
      });

      await expect(canActivateApplication()).resolves.toBe(true);
    });

    it('should deny with PERMISSION_DENIED when the default role of the application lacks the setting', async () => {
      mockCache({ requestedRoleId: 'role-id', canUpdateAllSettings: false });

      await expect(canActivateApplication()).rejects.toMatchObject({
        code: PermissionsExceptionCode.PERMISSION_DENIED,
      });
    });

    it('should allow when both the application and the agent roles grant the setting', async () => {
      mockCache({
        requestedRoleId: 'role-id',
        canUpdateAllSettings: true,
        canAgentRoleUpdateAllSettings: true,
      });

      await expect(
        canActivateApplication({ agentId: 'agent-id' }),
      ).resolves.toBe(true);
    });

    it.each([
      { title: 'the agent role lacks it', agentId: 'agent-id' },
      { title: 'the agent has no role', agentId: 'agent-without-role' },
    ])(
      'should deny with PERMISSION_DENIED a setting the application grants when $title',
      async ({ agentId }) => {
        mockCache({ requestedRoleId: 'role-id', canUpdateAllSettings: true });

        await expect(canActivateApplication({ agentId })).rejects.toMatchObject(
          {
            code: PermissionsExceptionCode.PERMISSION_DENIED,
          },
        );
      },
    );

    it('should deny with PERMISSION_DENIED when the application does not exist', async () => {
      mockCache({ requestedRoleId: 'role-id', canUpdateAllSettings: true });

      await expect(
        canActivateApplication({ applicationId: 'unknown-application-id' }),
      ).rejects.toMatchObject({
        code: PermissionsExceptionCode.PERMISSION_DENIED,
      });
    });
  });
});
