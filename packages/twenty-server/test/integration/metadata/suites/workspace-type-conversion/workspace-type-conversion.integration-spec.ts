import gql from 'graphql-tag';
import { createApiKey } from 'test/integration/graphql/utils/create-api-key.util';
import { findManyOperationFactory } from 'test/integration/graphql/utils/find-many-operation-factory.util';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import { updateWorkspaceMemberRole } from 'test/integration/metadata/suites/role/utils/update-workspace-member-role.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import {
  countActiveApiKeys,
  deactivatePrefilledWorkflows,
  findMemberRoleUniversalIdentifiers,
  findRoleIdByUniversalIdentifier,
  findWorkspaceTypeAndDefaultRole,
  insertConnectedAccountAndActiveWorkflow,
} from 'test/integration/metadata/suites/workspace-type-conversion/utils/workspace-type-conversion-fixtures.util';
import { addPermissionTestWorkspaceMember } from 'test/integration/permissions/utils/add-permission-test-workspace-member.util';
import { createPermissionTestActiveWorkspace } from 'test/integration/permissions/utils/create-permission-test-active-workspace.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { mockConfigVariables } from 'test/integration/utils/mock-config-variables.util';
import { MEMBER_ROLE_UNIVERSAL_IDENTIFIER } from 'twenty-shared/constants';

import { type PostgresAdvisoryLockService } from 'src/database/typeorm/postgres-advisory-lock.service';
import { type BillingSubscriptionEntity } from 'src/engine/core-modules/billing/entities/billing-subscription.entity';
import { BillingPlanKey } from 'src/engine/core-modules/billing/enums/billing-plan-key.enum';
import { BillingProductKey } from 'src/engine/core-modules/billing/enums/billing-product-key.enum';
import { SubscriptionStatus } from 'src/engine/core-modules/billing/enums/billing-subscription-status.enum';
import { type BillingSubscriptionUpdateService } from 'src/engine/core-modules/billing/services/billing-subscription-update.service';
import { type BillingSubscriptionService } from 'src/engine/core-modules/billing/services/billing-subscription.service';
import { type StripeCustomerService } from 'src/engine/core-modules/billing/stripe/services/stripe-customer.service';
import { type TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { getWorkspaceTypeConversionLockName } from 'src/engine/core-modules/workspace-type-conversion/utils/get-workspace-type-conversion-lock-name.util';
import { ADMIN_ROLE_UNIVERSAL_IDENTIFIER } from 'src/engine/metadata-modules/role/constants/admin-role-universal-identifier.constant';
import { APP_DEVELOPER_ROLE_UNIVERSAL_IDENTIFIER } from 'src/engine/metadata-modules/role/constants/app-developer-role-universal-identifier.constant';
import { type RoleService } from 'src/engine/metadata-modules/role/role.service';

const ELIGIBILITY_QUERY = gql`
  query WorkspaceTypeConversionEligibility {
    workspaceTypeConversionEligibility {
      canConvert
      blockers
    }
  }
`;

const CONVERT_TO_APP_DEVELOPER_MUTATION = gql`
  mutation ConvertWorkspaceToAppDeveloper {
    convertWorkspaceToAppDeveloper
  }
`;

const CONVERT_TO_CRM_MUTATION = gql`
  mutation ConvertWorkspaceToCrm($planKey: BillingPlanKey!) {
    convertWorkspaceToCrm(planKey: $planKey)
  }
`;

const API_KEY_EXPIRES_AT = '2099-01-01T00:00:00Z';

// CI runs integration tests without billing tables, so the subscription is stubbed
const buildBillingSubscription = () =>
  ({
    stripeCustomerId: 'cus_conversion',
    status: SubscriptionStatus.Active,
    phases: [],
    cancelAtPeriodEnd: false,
    billingSubscriptionItems: [
      {
        billingProduct: {
          metadata: {
            planKey: BillingPlanKey.PRO,
            productKey: BillingProductKey.BASE_PRODUCT,
          },
        },
      },
    ],
  }) as unknown as BillingSubscriptionEntity;

describe('Workspace type conversion', () => {
  let workspaceId: string;
  let workspaceOrigin: string;
  let inviteHash: string;
  let adminAccessToken: string;
  let adminRoleId: string;
  let secondWorkspaceMemberId: string;
  let billingSubscription: BillingSubscriptionEntity;
  let changePlanSpy: jest.SpyInstance;
  let hasPaymentMethodSpy: jest.SpyInstance;

  const getEligibility = () =>
    makeMetadataApiRequest({ query: ELIGIBILITY_QUERY }, adminAccessToken);

  const convertToAppDeveloper = () =>
    makeMetadataApiRequest(
      { query: CONVERT_TO_APP_DEVELOPER_MUTATION },
      adminAccessToken,
    );

  const convertToCrm = (planKey: BillingPlanKey) =>
    makeMetadataApiRequest(
      { query: CONVERT_TO_CRM_MUTATION, variables: { planKey } },
      adminAccessToken,
    );

  const findPeople = () =>
    makeGraphqlApiRequest(
      findManyOperationFactory({
        objectMetadataSingularName: 'person',
        objectMetadataPluralName: 'people',
        gqlFields: 'id',
      }),
      adminAccessToken,
    );

  const findRoleIdOrThrow = async (universalIdentifier: string) => {
    const roleId = await findRoleIdByUniversalIdentifier({
      workspaceId,
      universalIdentifier,
    });

    if (roleId === undefined) {
      throw new Error(`Role ${universalIdentifier} not found`);
    }

    return roleId;
  };

  beforeAll(async () => {
    ({ workspaceId, workspaceOrigin, inviteHash, adminAccessToken } =
      await createPermissionTestActiveWorkspace());

    await deactivatePrefilledWorkflows(workspaceId);

    adminRoleId = await findRoleIdOrThrow(ADMIN_ROLE_UNIVERSAL_IDENTIFIER);
    billingSubscription = buildBillingSubscription();

    const billingSubscriptionUpdateService =
      getAppProviderByClassName<BillingSubscriptionUpdateService>(
        'BillingSubscriptionUpdateService',
      );

    jest
      .spyOn(
        getAppProviderByClassName<BillingSubscriptionService>(
          'BillingSubscriptionService',
        ),
        'getCurrentBillingSubscription',
      )
      .mockImplementation(async () => billingSubscription);
    jest
      .spyOn(
        billingSubscriptionUpdateService,
        'assertPlanIsAvailableForWorkspaceTypeConversionOrThrow',
      )
      .mockResolvedValue();
    changePlanSpy = jest
      .spyOn(
        billingSubscriptionUpdateService,
        'changePlanForWorkspaceTypeConversion',
      )
      .mockResolvedValue();
    hasPaymentMethodSpy = jest
      .spyOn(
        getAppProviderByClassName<StripeCustomerService>(
          'StripeCustomerService',
        ),
        'hasPaymentMethod',
      )
      .mockResolvedValue(true);
  });

  afterAll(() => {
    jest.restoreAllMocks();
  });

  it('should refuse the conversion while developer workspaces are disabled', async () => {
    const eligibilityResponse = await getEligibility();
    const conversionResponse = await convertToAppDeveloper();

    expect(eligibilityResponse.body.errors[0].extensions).toMatchObject({
      code: 'FORBIDDEN',
      subCode: 'ENVIRONMENT_VAR_NOT_ENABLED',
    });
    expect(conversionResponse.body.errors[0].extensions).toMatchObject({
      code: 'FORBIDDEN',
      subCode: 'ENVIRONMENT_VAR_NOT_ENABLED',
    });
  });

  describe('with developer workspaces enabled', () => {
    beforeAll(() => {
      mockConfigVariables({
        IS_APP_DEVELOPER_WORKSPACE_ENABLED: true,
        BILLING_PLANS: {
          [BillingPlanKey.PRO]: {
            isDefault: true,
            upgradePlanKeys: [BillingPlanKey.ENTERPRISE],
          },
          [BillingPlanKey.ENTERPRISE]: {
            downgradePlanKeys: [BillingPlanKey.PRO],
          },
        },
      });
      jest
        .spyOn(
          getAppProviderByClassName<TwentyConfigService>('TwentyConfigService'),
          'isBillingEnabled',
        )
        .mockReturnValue(true);
    });

    it('should report every blocker and refuse the conversion', async () => {
      secondWorkspaceMemberId = await addPermissionTestWorkspaceMember({
        workspaceId,
        workspaceOrigin,
        inviteHash,
        roleId: await findRoleIdOrThrow(MEMBER_ROLE_UNIVERSAL_IDENTIFIER),
        adminAccessToken,
      });
      billingSubscription.cancelAtPeriodEnd = true;

      const removeConnectedAccountAndActiveWorkflow =
        await insertConnectedAccountAndActiveWorkflow(workspaceId);

      const eligibilityResponse = await getEligibility();
      const conversionResponse = await convertToAppDeveloper();

      await removeConnectedAccountAndActiveWorkflow();
      billingSubscription.cancelAtPeriodEnd = false;
      await updateWorkspaceMemberRole({
        input: {
          workspaceMemberId: secondWorkspaceMemberId,
          roleId: adminRoleId,
        },
        expectToFail: false,
        token: adminAccessToken,
      });

      expect(
        eligibilityResponse.body.data.workspaceTypeConversionEligibility,
      ).toEqual({
        canConvert: false,
        blockers: [
          'PENDING_SUBSCRIPTION_CHANGE',
          'MEMBER_WITHOUT_ADMIN_ROLE',
          'CONNECTED_ACCOUNT',
          'ACTIVE_WORKFLOW',
        ],
      });
      expect(conversionResponse.body.errors[0].extensions).toMatchObject({
        code: 'FORBIDDEN',
        subCode: 'WORKSPACE_TYPE_CONVERSION_NOT_ELIGIBLE',
      });
      expect(await findWorkspaceTypeAndDefaultRole(workspaceId)).toEqual({
        type: 'CRM',
        defaultRoleUniversalIdentifier: MEMBER_ROLE_UNIVERSAL_IDENTIFIER,
      });
      expect(changePlanSpy).not.toHaveBeenCalled();
    });

    it('should report a workspace without blocker as convertible', async () => {
      const { body } = await getEligibility();

      expect(body.data.workspaceTypeConversionEligibility).toEqual({
        canConvert: true,
        blockers: [],
      });
    });

    it('should restrict the workspace before the plan change, and complete on retry', async () => {
      const apiKeyResponse = await createApiKey({
        name: 'Issued before conversion',
        expiresAt: API_KEY_EXPIRES_AT,
        roleId: adminRoleId,
        accessToken: adminAccessToken,
      });

      expect(apiKeyResponse.body.errors).toBeUndefined();

      changePlanSpy.mockRejectedValueOnce(new Error('Stripe is unavailable'));

      const failedResponse = await convertToAppDeveloper();

      expect(failedResponse.body.errors).toHaveLength(1);
      expect(await findWorkspaceTypeAndDefaultRole(workspaceId)).toEqual({
        type: 'APP_DEVELOPER',
        defaultRoleUniversalIdentifier: APP_DEVELOPER_ROLE_UNIVERSAL_IDENTIFIER,
      });

      const retriedResponse = await convertToAppDeveloper();

      expect(retriedResponse.body.errors).toBeUndefined();
      expect(retriedResponse.body.data.convertWorkspaceToAppDeveloper).toBe(
        true,
      );
      expect(changePlanSpy).toHaveBeenLastCalledWith({
        workspaceId,
        targetPlanKey: BillingPlanKey.APP_DEVELOPER,
      });
      expect(await findMemberRoleUniversalIdentifiers(workspaceId)).toEqual([
        APP_DEVELOPER_ROLE_UNIVERSAL_IDENTIFIER,
        APP_DEVELOPER_ROLE_UNIVERSAL_IDENTIFIER,
      ]);
      expect(await countActiveApiKeys(workspaceId)).toBe(0);
    });

    it('should leave a developer workspace without access to records', async () => {
      const { body } = await findPeople();

      expect(body.errors[0].extensions.code).toBe('FORBIDDEN');
    });

    it('should only let the App developer role be assigned in a developer workspace', async () => {
      const { errors: memberRoleErrors } = await updateWorkspaceMemberRole({
        input: {
          workspaceMemberId: secondWorkspaceMemberId,
          roleId: adminRoleId,
        },
        expectToFail: true,
        token: adminAccessToken,
      });
      const adminApiKeyResponse = await createApiKey({
        name: 'Admin key in a developer workspace',
        expiresAt: API_KEY_EXPIRES_AT,
        roleId: adminRoleId,
        accessToken: adminAccessToken,
      });
      const appDeveloperApiKeyResponse = await createApiKey({
        name: 'App developer key',
        expiresAt: API_KEY_EXPIRES_AT,
        roleId: await findRoleIdOrThrow(
          APP_DEVELOPER_ROLE_UNIVERSAL_IDENTIFIER,
        ),
        accessToken: adminAccessToken,
      });

      expect(memberRoleErrors).toHaveLength(1);
      expect(adminApiKeyResponse.body.errors).toHaveLength(1);
      expect(appDeveloperApiKeyResponse.body.errors).toBeUndefined();
      expect(await countActiveApiKeys(workspaceId)).toBe(1);
    });

    it('should refuse a conversion while another one is running', async () => {
      const lockResult =
        await getAppProviderByClassName<PostgresAdvisoryLockService>(
          'PostgresAdvisoryLockService',
        ).tryWithLock(getWorkspaceTypeConversionLockName(workspaceId), () =>
          convertToCrm(BillingPlanKey.PRO),
        );

      if (!lockResult.acquired) {
        throw new Error('The conversion lock should be free');
      }

      expect(lockResult.value.body.errors[0].extensions).toMatchObject({
        code: 'CONFLICT',
        subCode: 'WORKSPACE_TYPE_CONVERSION_IN_PROGRESS',
      });
    });

    it('should refuse converting back without a payment method or to a plan that is not on sale', async () => {
      hasPaymentMethodSpy.mockResolvedValueOnce(false);

      const eligibilityResponse = await getEligibility();

      hasPaymentMethodSpy.mockResolvedValueOnce(false);

      const withoutPaymentMethodResponse = await convertToCrm(
        BillingPlanKey.PRO,
      );
      const notSellablePlanResponse = await convertToCrm(
        BillingPlanKey.APP_DEVELOPER,
      );

      expect(
        eligibilityResponse.body.data.workspaceTypeConversionEligibility,
      ).toEqual({ canConvert: false, blockers: ['PAYMENT_METHOD_MISSING'] });
      expect(
        withoutPaymentMethodResponse.body.errors[0].extensions,
      ).toMatchObject({
        code: 'FORBIDDEN',
        subCode: 'WORKSPACE_TYPE_CONVERSION_NOT_ELIGIBLE',
      });
      expect(notSellablePlanResponse.body.errors[0].extensions).toMatchObject({
        subCode: 'BILLING_PLAN_NOT_ALLOWED',
      });
      expect(changePlanSpy).not.toHaveBeenCalledWith(
        expect.objectContaining({ targetPlanKey: BillingPlanKey.PRO }),
      );
    });

    it('should keep the workspace restricted while the plan change is not paid', async () => {
      billingSubscription.status = SubscriptionStatus.PastDue;

      const { body } = await convertToCrm(BillingPlanKey.PRO);

      billingSubscription.status = SubscriptionStatus.Active;

      expect(body.errors[0].extensions).toMatchObject({
        subCode: 'BILLING_UPGRADE_INVOICE_PAYMENT_FAILED',
      });
      expect(changePlanSpy).toHaveBeenLastCalledWith({
        workspaceId,
        targetPlanKey: BillingPlanKey.PRO,
      });
      expect(await findWorkspaceTypeAndDefaultRole(workspaceId)).toEqual({
        type: 'APP_DEVELOPER',
        defaultRoleUniversalIdentifier: APP_DEVELOPER_ROLE_UNIVERSAL_IDENTIFIER,
      });
      expect(await findMemberRoleUniversalIdentifiers(workspaceId)).toEqual([
        APP_DEVELOPER_ROLE_UNIVERSAL_IDENTIFIER,
        APP_DEVELOPER_ROLE_UNIVERSAL_IDENTIFIER,
      ]);
    });

    it('should restrict again a workspace whose conversion back stopped halfway', async () => {
      jest
        .spyOn(
          getAppProviderByClassName<RoleService>('RoleService'),
          'deleteManyRoles',
        )
        .mockRejectedValueOnce(new Error('Role deletion failed'));

      const interruptedResponse = await convertToCrm(BillingPlanKey.PRO);

      expect(interruptedResponse.body.errors).toHaveLength(1);
      expect(await findMemberRoleUniversalIdentifiers(workspaceId)).toEqual([
        ADMIN_ROLE_UNIVERSAL_IDENTIFIER,
        ADMIN_ROLE_UNIVERSAL_IDENTIFIER,
      ]);

      changePlanSpy.mockRejectedValueOnce(new Error('Stripe is unavailable'));

      const failedResponse = await convertToAppDeveloper();

      expect(failedResponse.body.errors).toHaveLength(1);
      expect(changePlanSpy).toHaveBeenLastCalledWith({
        workspaceId,
        targetPlanKey: BillingPlanKey.APP_DEVELOPER,
      });
      expect(await findWorkspaceTypeAndDefaultRole(workspaceId)).toEqual({
        type: 'APP_DEVELOPER',
        defaultRoleUniversalIdentifier: APP_DEVELOPER_ROLE_UNIVERSAL_IDENTIFIER,
      });
      expect(await findMemberRoleUniversalIdentifiers(workspaceId)).toEqual([
        APP_DEVELOPER_ROLE_UNIVERSAL_IDENTIFIER,
        APP_DEVELOPER_ROLE_UNIVERSAL_IDENTIFIER,
      ]);
      expect((await findPeople()).body.errors[0].extensions.code).toBe(
        'FORBIDDEN',
      );

      const appDeveloperApiKeyResponse = await createApiKey({
        name: 'App developer key issued before the retry',
        expiresAt: API_KEY_EXPIRES_AT,
        roleId: await findRoleIdOrThrow(
          APP_DEVELOPER_ROLE_UNIVERSAL_IDENTIFIER,
        ),
        accessToken: adminAccessToken,
      });
      const retriedResponse = await convertToAppDeveloper();

      expect(appDeveloperApiKeyResponse.body.errors).toBeUndefined();
      expect(retriedResponse.body.errors).toBeUndefined();
      expect(await countActiveApiKeys(workspaceId)).toBe(1);
    });

    it('should keep the workspace restricted when the plan change fails, and unlock on retry', async () => {
      changePlanSpy.mockRejectedValueOnce(new Error('Stripe is unavailable'));

      const failedResponse = await convertToCrm(BillingPlanKey.PRO);

      expect(failedResponse.body.errors).toHaveLength(1);
      expect(await findWorkspaceTypeAndDefaultRole(workspaceId)).toEqual({
        type: 'APP_DEVELOPER',
        defaultRoleUniversalIdentifier: APP_DEVELOPER_ROLE_UNIVERSAL_IDENTIFIER,
      });

      const retriedResponse = await convertToCrm(BillingPlanKey.PRO);

      expect(retriedResponse.body.errors).toBeUndefined();
      expect(changePlanSpy).toHaveBeenLastCalledWith({
        workspaceId,
        targetPlanKey: BillingPlanKey.PRO,
      });
      expect(await findWorkspaceTypeAndDefaultRole(workspaceId)).toEqual({
        type: 'CRM',
        defaultRoleUniversalIdentifier: MEMBER_ROLE_UNIVERSAL_IDENTIFIER,
      });
      expect(await findMemberRoleUniversalIdentifiers(workspaceId)).toEqual([
        ADMIN_ROLE_UNIVERSAL_IDENTIFIER,
        ADMIN_ROLE_UNIVERSAL_IDENTIFIER,
      ]);
      expect(
        await findRoleIdByUniversalIdentifier({
          workspaceId,
          universalIdentifier: APP_DEVELOPER_ROLE_UNIVERSAL_IDENTIFIER,
        }),
      ).toBeUndefined();
      expect(await countActiveApiKeys(workspaceId)).toBe(0);
      expect((await findPeople()).body.errors).toBeUndefined();
    });
  });
});
