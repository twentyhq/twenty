import gql from 'graphql-tag';
import { findManyApplications } from 'test/integration/graphql/utils/find-many-applications.util';
import { generateAppleAdminApplicationTokenPair } from 'test/integration/utils/generate-apple-admin-application-token-pair.util';
import { generateApplicationTokenPair } from 'test/integration/utils/generate-application-token-pair.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { v4 as uuidv4 } from 'uuid';

import { AUTH_PRINCIPAL_REFUSED_MESSAGE } from 'src/engine/guards/constants/auth-principal-refused-message.constant';
import { TWENTY_STANDARD_APPLICATION } from 'src/engine/workspace-manager/twenty-standard-application/constants/twenty-standard-applications';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const GET_APP_KEY_VALUE = gql`
  query AppKeyValue($key: String!, $scope: AppKeyValueScope) {
    appKeyValue(key: $key, scope: $scope) {
      key
      value
      scope
    }
  }
`;

const SET_APP_KEY_VALUE = gql`
  mutation SetAppKeyValue($input: SetAppKeyValueInput!) {
    setAppKeyValue(input: $input) {
      key
      value
      scope
    }
  }
`;

const DELETE_APP_KEY_VALUE = gql`
  mutation DeleteAppKeyValue(
    $key: String!
    $scope: AppKeyValueScope
    $isWritableByLogicFunctionsOnly: Boolean
  ) {
    deleteAppKeyValue(
      key: $key
      scope: $scope
      isWritableByLogicFunctionsOnly: $isWritableByLogicFunctionsOnly
    )
  }
`;

const KEY_PREFIX = `test-kv-${uuidv4()}`;

describe('application key-value store (e2e)', () => {
  let appToken: string;
  let appTokenWithoutUser: string;

  beforeAll(async () => {
    const { data } = await findManyApplications({ expectToFail: false });

    const standardApplication = data.findManyApplications.find(
      (application) =>
        application.universalIdentifier ===
        TWENTY_STANDARD_APPLICATION.universalIdentifier,
    );

    expect(standardApplication).toBeDefined();

    const tokenPair = await generateAppleAdminApplicationTokenPair({
      applicationId: standardApplication!.id,
    });

    appToken = tokenPair.applicationAccessToken.token;

    const tokenPairWithoutUser = await generateApplicationTokenPair({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      applicationId: standardApplication!.id,
    });

    appTokenWithoutUser = tokenPairWithoutUser.applicationAccessToken.token;
  });

  afterAll(async () => {
    await globalThis.testDataSource.query(
      `DELETE FROM core."keyValuePair" WHERE "key" LIKE $1`,
      [`${KEY_PREFIX}%`],
    );
  });

  it('rejects requests that do not carry an APPLICATION_ACCESS token', async () => {
    const response = await makeMetadataApiRequest({
      query: GET_APP_KEY_VALUE,
      variables: { key: `${KEY_PREFIX}:no-app-token` },
    });

    expect(response.body.errors).toBeDefined();
    expect(response.body.errors[0].extensions.code).toBe('FORBIDDEN');
    expect(response.body.errors[0].message).toBe(
      AUTH_PRINCIPAL_REFUSED_MESSAGE,
    );
  });

  it('sets, reads, overwrites and deletes a WORKSPACE entry', async () => {
    const key = `${KEY_PREFIX}:workspace`;

    const setResponse = await makeMetadataApiRequest(
      {
        query: SET_APP_KEY_VALUE,
        variables: { input: { key, value: { count: 1 } } },
      },
      appToken,
    );

    expect(setResponse.body.errors).toBeUndefined();
    expect(setResponse.body.data.setAppKeyValue).toEqual({
      key,
      value: { count: 1 },
      scope: 'WORKSPACE',
    });

    const overwriteResponse = await makeMetadataApiRequest(
      {
        query: SET_APP_KEY_VALUE,
        variables: { input: { key, value: 'overwritten' } },
      },
      appToken,
    );

    expect(overwriteResponse.body.errors).toBeUndefined();

    const getResponse = await makeMetadataApiRequest(
      { query: GET_APP_KEY_VALUE, variables: { key } },
      appToken,
    );

    expect(getResponse.body.errors).toBeUndefined();
    expect(getResponse.body.data.appKeyValue.value).toBe('overwritten');

    const deleteResponse = await makeMetadataApiRequest(
      { query: DELETE_APP_KEY_VALUE, variables: { key } },
      appToken,
    );

    expect(deleteResponse.body.errors).toBeUndefined();
    expect(deleteResponse.body.data.deleteAppKeyValue).toBe(true);

    const getAfterDeleteResponse = await makeMetadataApiRequest(
      { query: GET_APP_KEY_VALUE, variables: { key } },
      appToken,
    );

    expect(getAfterDeleteResponse.body.data.appKeyValue).toBeNull();

    const deleteAgainResponse = await makeMetadataApiRequest(
      { query: DELETE_APP_KEY_VALUE, variables: { key } },
      appToken,
    );

    expect(deleteAgainResponse.body.data.deleteAppKeyValue).toBe(false);
  });

  it('returns null for a missing key', async () => {
    const response = await makeMetadataApiRequest(
      {
        query: GET_APP_KEY_VALUE,
        variables: { key: `${KEY_PREFIX}:missing` },
      },
      appToken,
    );

    expect(response.body.errors).toBeUndefined();
    expect(response.body.data.appKeyValue).toBeNull();
  });

  it('lets only a token without a user write and delete a protected entry', async () => {
    const key = `${KEY_PREFIX}:protected`;

    const userBoundSetResponse = await makeMetadataApiRequest(
      {
        query: SET_APP_KEY_VALUE,
        variables: {
          input: { key, value: 0, isWritableByLogicFunctionsOnly: true },
        },
      },
      appToken,
    );

    expect(userBoundSetResponse.body.errors[0].extensions.code).toBe(
      'FORBIDDEN',
    );

    const setResponse = await makeMetadataApiRequest(
      {
        query: SET_APP_KEY_VALUE,
        variables: {
          input: {
            key,
            value: { usedMinutes: 42 },
            isWritableByLogicFunctionsOnly: true,
          },
        },
      },
      appTokenWithoutUser,
    );

    expect(setResponse.body.errors).toBeUndefined();
    expect(setResponse.body.data.setAppKeyValue).toEqual({
      key,
      value: { usedMinutes: 42 },
      scope: 'WORKSPACE',
    });

    const storedRows = await globalThis.testDataSource.query(
      `SELECT "type" FROM core."keyValuePair" WHERE "key" = $1`,
      [key],
    );

    expect(storedRows).toEqual([{ type: 'APPLICATION_PROTECTED_VARIABLE' }]);

    const userBoundOverwriteResponse = await makeMetadataApiRequest(
      {
        query: SET_APP_KEY_VALUE,
        variables: {
          input: {
            key,
            value: { usedMinutes: 0 },
            isWritableByLogicFunctionsOnly: true,
          },
        },
      },
      appToken,
    );

    expect(userBoundOverwriteResponse.body.errors[0].extensions.code).toBe(
      'FORBIDDEN',
    );

    const userBoundDeleteResponse = await makeMetadataApiRequest(
      { query: DELETE_APP_KEY_VALUE, variables: { key } },
      appToken,
    );

    expect(userBoundDeleteResponse.body.errors).toBeUndefined();
    expect(userBoundDeleteResponse.body.data.deleteAppKeyValue).toBe(false);

    const userBoundGetResponse = await makeMetadataApiRequest(
      { query: GET_APP_KEY_VALUE, variables: { key } },
      appToken,
    );

    expect(userBoundGetResponse.body.errors).toBeUndefined();
    expect(userBoundGetResponse.body.data.appKeyValue).toEqual({
      key,
      value: { usedMinutes: 42 },
      scope: 'WORKSPACE',
    });

    const userBoundDeleteWithOptionResponse = await makeMetadataApiRequest(
      {
        query: DELETE_APP_KEY_VALUE,
        variables: { key, isWritableByLogicFunctionsOnly: true },
      },
      appToken,
    );

    expect(
      userBoundDeleteWithOptionResponse.body.errors[0].extensions.code,
    ).toBe('FORBIDDEN');

    const deleteWithoutOptionResponse = await makeMetadataApiRequest(
      { query: DELETE_APP_KEY_VALUE, variables: { key } },
      appTokenWithoutUser,
    );

    expect(deleteWithoutOptionResponse.body.errors).toBeUndefined();
    expect(deleteWithoutOptionResponse.body.data.deleteAppKeyValue).toBe(false);

    const storedRowsAfterRefusedDeletes = await globalThis.testDataSource.query(
      `SELECT "type" FROM core."keyValuePair" WHERE "key" = $1`,
      [key],
    );

    expect(storedRowsAfterRefusedDeletes).toEqual([
      { type: 'APPLICATION_PROTECTED_VARIABLE' },
    ]);

    const deleteResponse = await makeMetadataApiRequest(
      {
        query: DELETE_APP_KEY_VALUE,
        variables: { key, isWritableByLogicFunctionsOnly: true },
      },
      appTokenWithoutUser,
    );

    expect(deleteResponse.body.errors).toBeUndefined();
    expect(deleteResponse.body.data.deleteAppKeyValue).toBe(true);
  });

  it('refuses an unprotected write on a key that holds a protected entry', async () => {
    const key = `${KEY_PREFIX}:protected-against-unprotected-write`;

    await makeMetadataApiRequest(
      {
        query: SET_APP_KEY_VALUE,
        variables: {
          input: { key, value: 42, isWritableByLogicFunctionsOnly: true },
        },
      },
      appTokenWithoutUser,
    );

    for (const token of [appToken, appTokenWithoutUser]) {
      const unprotectedSetResponse = await makeMetadataApiRequest(
        { query: SET_APP_KEY_VALUE, variables: { input: { key, value: 0 } } },
        token,
      );

      expect(unprotectedSetResponse.body.errors[0].extensions.code).toBe(
        'FORBIDDEN',
      );
    }

    const getResponse = await makeMetadataApiRequest(
      { query: GET_APP_KEY_VALUE, variables: { key } },
      appToken,
    );

    expect(getResponse.body.data.appKeyValue.value).toBe(42);
  });

  it('lets a protected write take over a key first written unprotected', async () => {
    const key = `${KEY_PREFIX}:taken-over`;

    const unprotectedSetResponse = await makeMetadataApiRequest(
      { query: SET_APP_KEY_VALUE, variables: { input: { key, value: 0 } } },
      appToken,
    );

    expect(unprotectedSetResponse.body.errors).toBeUndefined();

    const protectedSetResponse = await makeMetadataApiRequest(
      {
        query: SET_APP_KEY_VALUE,
        variables: {
          input: { key, value: 42, isWritableByLogicFunctionsOnly: true },
        },
      },
      appTokenWithoutUser,
    );

    expect(protectedSetResponse.body.errors).toBeUndefined();

    const unprotectedSetAfterTakeoverResponse = await makeMetadataApiRequest(
      { query: SET_APP_KEY_VALUE, variables: { input: { key, value: 0 } } },
      appToken,
    );

    expect(
      unprotectedSetAfterTakeoverResponse.body.errors[0].extensions.code,
    ).toBe('FORBIDDEN');

    const getResponse = await makeMetadataApiRequest(
      { query: GET_APP_KEY_VALUE, variables: { key } },
      appToken,
    );

    expect(getResponse.body.data.appKeyValue.value).toBe(42);
  });

  it('rejects a protected SERVER entry', async () => {
    const key = `${KEY_PREFIX}:protected-server`;

    const protectedServerSetResponse = await makeMetadataApiRequest(
      {
        query: SET_APP_KEY_VALUE,
        variables: {
          input: { key, scope: 'SERVER', isWritableByLogicFunctionsOnly: true },
        },
      },
      appTokenWithoutUser,
    );

    expect(protectedServerSetResponse.body.errors[0].extensions.code).toBe(
      'BAD_USER_INPUT',
    );

    const protectedServerDeleteResponse = await makeMetadataApiRequest(
      {
        query: DELETE_APP_KEY_VALUE,
        variables: {
          key,
          scope: 'SERVER',
          isWritableByLogicFunctionsOnly: true,
        },
      },
      appTokenWithoutUser,
    );

    expect(protectedServerDeleteResponse.body.errors[0].extensions.code).toBe(
      'BAD_USER_INPUT',
    );

    const storedRows = await globalThis.testDataSource.query(
      `SELECT "type" FROM core."keyValuePair" WHERE "key" = $1`,
      [key],
    );

    expect(storedRows).toEqual([]);
  });

  it('claims a SERVER key for the caller workspace and keeps it separate from WORKSPACE entries', async () => {
    const key = `${KEY_PREFIX}:server`;

    const claimResponse = await makeMetadataApiRequest(
      {
        query: SET_APP_KEY_VALUE,
        variables: { input: { key, scope: 'SERVER' } },
      },
      appToken,
    );

    expect(claimResponse.body.errors).toBeUndefined();
    expect(claimResponse.body.data.setAppKeyValue).toEqual({
      key,
      value: SEED_APPLE_WORKSPACE_ID,
      scope: 'SERVER',
    });

    // Claiming again from the same workspace is idempotent
    const reclaimResponse = await makeMetadataApiRequest(
      {
        query: SET_APP_KEY_VALUE,
        variables: { input: { key, scope: 'SERVER' } },
      },
      appToken,
    );

    expect(reclaimResponse.body.errors).toBeUndefined();
    expect(reclaimResponse.body.data.setAppKeyValue.value).toBe(
      SEED_APPLE_WORKSPACE_ID,
    );

    const getServerScopeResponse = await makeMetadataApiRequest(
      { query: GET_APP_KEY_VALUE, variables: { key, scope: 'SERVER' } },
      appToken,
    );

    expect(getServerScopeResponse.body.data.appKeyValue.value).toBe(
      SEED_APPLE_WORKSPACE_ID,
    );

    const getWorkspaceScopeResponse = await makeMetadataApiRequest(
      { query: GET_APP_KEY_VALUE, variables: { key } },
      appToken,
    );

    expect(getWorkspaceScopeResponse.body.data.appKeyValue).toBeNull();

    const releaseResponse = await makeMetadataApiRequest(
      { query: DELETE_APP_KEY_VALUE, variables: { key, scope: 'SERVER' } },
      appToken,
    );

    expect(releaseResponse.body.data.deleteAppKeyValue).toBe(true);

    const getAfterReleaseResponse = await makeMetadataApiRequest(
      { query: GET_APP_KEY_VALUE, variables: { key, scope: 'SERVER' } },
      appToken,
    );

    expect(getAfterReleaseResponse.body.data.appKeyValue).toBeNull();
  });

  it('ignores a provided value for SERVER claims and stores the caller workspaceId', async () => {
    const response = await makeMetadataApiRequest(
      {
        query: SET_APP_KEY_VALUE,
        variables: {
          input: {
            key: `${KEY_PREFIX}:server-foreign-value`,
            value: 'some-other-workspace-id',
            scope: 'SERVER',
          },
        },
      },
      appToken,
    );

    expect(response.body.errors).toBeUndefined();
    expect(response.body.data.setAppKeyValue.value).toBe(
      SEED_APPLE_WORKSPACE_ID,
    );
  });
});
