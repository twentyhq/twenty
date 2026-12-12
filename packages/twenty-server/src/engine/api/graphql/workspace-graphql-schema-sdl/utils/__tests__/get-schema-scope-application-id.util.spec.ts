import { getSchemaScopeApplicationId } from 'src/engine/api/graphql/workspace-graphql-schema-sdl/utils/get-schema-scope-application-id.util';
import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { type FlatApplicationCacheMaps } from 'src/engine/core-modules/application/types/flat-application-cache-maps.type';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';

const WORKSPACE_CUSTOM_APPLICATION_ID = 'c3d4e5f6-a7b8-4c9d-8e0f-1a2b3c4d5e6f';
const INSTALLED_APPLICATION_ID = 'b1a4c0d2-6e1f-4a6b-9c1d-0f2e3a4b5c6d';
const OAUTH_ONLY_APPLICATION_ID = 'a9f8e7d6-c5b4-4a39-8281-706f5e4d3c2b';
const UNKNOWN_APPLICATION_ID = 'd4e5f6a7-b8c9-4d0e-9f1a-2b3c4d5e6f70';

const buildFlatApplication = ({
  id,
  sourceType,
}: Pick<FlatApplication, 'id' | 'sourceType'>) =>
  ({ id, universalIdentifier: id, sourceType }) as FlatApplication;

const flatApplicationMaps: FlatApplicationCacheMaps = {
  byId: {
    [WORKSPACE_CUSTOM_APPLICATION_ID]: buildFlatApplication({
      id: WORKSPACE_CUSTOM_APPLICATION_ID,
      sourceType: ApplicationRegistrationSourceType.LOCAL,
    }),
    [INSTALLED_APPLICATION_ID]: buildFlatApplication({
      id: INSTALLED_APPLICATION_ID,
      sourceType: ApplicationRegistrationSourceType.NPM,
    }),
    [OAUTH_ONLY_APPLICATION_ID]: buildFlatApplication({
      id: OAUTH_ONLY_APPLICATION_ID,
      sourceType: ApplicationRegistrationSourceType.OAUTH_ONLY,
    }),
  },
  idByUniversalIdentifier: {},
};

const getScope = (
  applicationId: string | undefined,
  maps: FlatApplicationCacheMaps | undefined = flatApplicationMaps,
) =>
  getSchemaScopeApplicationId({
    applicationId,
    flatApplicationMaps: maps,
    workspaceCustomApplicationId: WORKSPACE_CUSTOM_APPLICATION_ID,
  });

describe('getSchemaScopeApplicationId', () => {
  it('should not scope the schema without an application', () => {
    expect(getScope(undefined)).toBeUndefined();
  });

  it('should not scope the schema of the workspace custom application', () => {
    expect(getScope(WORKSPACE_CUSTOM_APPLICATION_ID)).toBeUndefined();
  });

  it('should not scope the schema of the workspace custom application when it is missing from the maps', () => {
    expect(
      getScope(WORKSPACE_CUSTOM_APPLICATION_ID, undefined),
    ).toBeUndefined();
    expect(
      getScope(WORKSPACE_CUSTOM_APPLICATION_ID, {
        byId: {},
        idByUniversalIdentifier: {},
      }),
    ).toBeUndefined();
  });

  it('should not scope the schema of an OAuth-only application', () => {
    expect(getScope(OAUTH_ONLY_APPLICATION_ID)).toBeUndefined();
  });

  it('should scope the schema of an installed application to itself', () => {
    expect(getScope(INSTALLED_APPLICATION_ID)).toBe(INSTALLED_APPLICATION_ID);
  });

  it('should scope the schema of an unknown application to itself', () => {
    expect(getScope(UNKNOWN_APPLICATION_ID)).toBe(UNKNOWN_APPLICATION_ID);
  });
});
