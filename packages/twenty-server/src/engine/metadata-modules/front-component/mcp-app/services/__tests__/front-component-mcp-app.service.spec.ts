import { Test } from '@nestjs/testing';

import { Readable } from 'stream';

import {
  FRONT_COMPONENT_MCP_APP_BOOT_CONFIG_ELEMENT_ID,
  FRONT_COMPONENT_SHARED_DEPENDENCIES_IMPORT_SPECIFIER,
  frontComponentMcpAppBootConfigSchema,
} from 'twenty-shared/application';

import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { ApplicationTokenService } from 'src/engine/core-modules/auth/token/services/application-token.service';
import { type JwtTokenTypeEnum } from 'src/engine/core-modules/auth/types/jwt-token-type.enum';
import { DomainServerConfigService } from 'src/engine/core-modules/domain/domain-server-config/services/domain-server-config.service';
import { WorkspaceDomainsService } from 'src/engine/core-modules/domain/workspace-domains/services/workspace-domains.service';
import { FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';
import { FileStorageService } from 'src/engine/core-modules/file-storage/services/file-storage.service';
import { JwtWrapperService } from 'src/engine/core-modules/jwt/services/jwt-wrapper.service';
import { SdkClientArchiveService } from 'src/engine/core-modules/sdk-client/sdk-client-archive.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { FrontComponentException } from 'src/engine/metadata-modules/front-component/front-component.exception';
import { FrontComponentService } from 'src/engine/metadata-modules/front-component/front-component.service';
import { FrontComponentMcpAppModuleTokenService } from 'src/engine/metadata-modules/front-component/mcp-app/services/front-component-mcp-app-module-token.service';
import { FrontComponentMcpAppService } from 'src/engine/metadata-modules/front-component/mcp-app/services/front-component-mcp-app.service';
import { type FrontComponentMcpAppFrontComponent } from 'src/engine/metadata-modules/front-component/mcp-app/types/front-component-mcp-app-front-component.type';
import { type FrontComponentMcpAppModuleFileName } from 'src/engine/metadata-modules/front-component/mcp-app/types/front-component-mcp-app-module-file-name.type';
import { FrontComponentApplicationVariablesService } from 'src/engine/metadata-modules/front-component/services/front-component-application-variables.service';

jest.mock(
  'src/engine/core-modules/sdk-client/utils/get-installed-sdk-metadata-module.util',
  () => ({
    getInstalledSdkMetadataModule: async () => ({
      moduleBuffer: Buffer.from('export const metadata = true;'),
      checksum: 'sdk-metadata-checksum',
    }),
  }),
);

const WORKSPACE = {
  id: '20202020-0000-4000-8000-000000000001',
  subdomain: 'acme',
  customDomain: null,
  isCustomDomainEnabled: false,
};

const FRONT_COMPONENT: FrontComponentMcpAppFrontComponent = {
  id: '20202020-0000-4000-8000-000000000002',
  name: 'Pipeline',
  applicationId: '20202020-0000-4000-8000-000000000003',
  builtComponentPath: 'src/front-components/Pipeline.mjs',
  builtComponentChecksum: 'component-checksum',
  usesSdkClient: true,
};

const COMPONENT_SOURCE = [
  `import { React } from '${FRONT_COMPONENT_SHARED_DEPENDENCIES_IMPORT_SPECIFIER}';`,
  `import { CoreApiClient } from 'twenty-client-sdk/core';`,
  `import { MetadataApiClient } from 'twenty-client-sdk/metadata';`,
  `console.log('twenty-client-sdk/core');`,
].join('\n');

const SHARED_DEPENDENCIES_SOURCE = 'export const React = {};';

type ApplicationFixture = Pick<
  FlatApplication,
  | 'id'
  | 'universalIdentifier'
  | 'sdkClientCoreChecksum'
  | 'frontComponentSharedDependenciesChecksum'
  | 'frontComponentSharedDependenciesBuiltPath'
>;

const buildApplication = (
  overrides: Partial<ApplicationFixture> = {},
): ApplicationFixture => ({
  id: FRONT_COMPONENT.applicationId,
  universalIdentifier: '20202020-0000-4000-8000-000000000004',
  sdkClientCoreChecksum: 'sdk-core-checksum',
  frontComponentSharedDependenciesChecksum: 'shared-dependencies-checksum',
  frontComponentSharedDependenciesBuiltPath: 'shared-dependencies.mjs',
  ...overrides,
});

const BUILT_FILES: Record<string, string> = {
  [FRONT_COMPONENT.builtComponentPath]: COMPONENT_SOURCE,
  'shared-dependencies.mjs': SHARED_DEPENDENCIES_SOURCE,
};

const setup = async ({
  application = buildApplication(),
  frontComponent = FRONT_COMPONENT,
  isMcpAppsEnabled = true,
  functionsBaseUrl,
}: {
  application?: ApplicationFixture;
  frontComponent?: FrontComponentMcpAppFrontComponent;
  isMcpAppsEnabled?: boolean;
  functionsBaseUrl?: string;
} = {}) => {
  const testingModule = await Test.createTestingModule({
    providers: [
      FrontComponentMcpAppService,
      FrontComponentMcpAppModuleTokenService,
      {
        provide: JwtWrapperService,
        useValue: {
          generateAppSecret: (type: JwtTokenTypeEnum, appSecretBody: string) =>
            `app-secret-${type}-${appSecretBody}`,
        },
      },
      {
        provide: ApplicationService,
        useValue: {
          findInstalledFlatApplicationOrThrow: async () => application,
        },
      },
      {
        provide: FrontComponentService,
        useValue: { findByIdOrThrow: async () => frontComponent },
      },
      {
        provide: FeatureFlagService,
        useValue: { isFeatureEnabled: async () => isMcpAppsEnabled },
      },
      {
        provide: FileStorageService,
        useValue: {
          readFile: async ({ resourcePath }: { resourcePath: string }) =>
            Readable.from([Buffer.from(BUILT_FILES[resourcePath])]),
        },
      },
      {
        provide: SdkClientArchiveService,
        useValue: {
          getClientModuleFromArchive: async () =>
            Buffer.from('export const core = true;'),
        },
      },
      {
        provide: DomainServerConfigService,
        useValue: {
          buildBaseUrl: ({ pathname }: { pathname: string }) =>
            new URL(pathname, 'https://app.twenty.com'),
        },
      },
      {
        provide: WorkspaceDomainsService,
        useValue: {
          buildApplicationFunctionsBaseUrl: async () => functionsBaseUrl,
          buildWorkspaceURL: () => new URL('https://acme.twenty.com'),
        },
      },
      {
        provide: TwentyConfigService,
        useValue: { get: () => 'https://api.twenty.com' },
      },
      {
        provide: ApplicationTokenService,
        useValue: {
          generateApplicationAccessToken: async () => ({
            token: 'application-access-token',
          }),
        },
      },
      {
        provide: FrontComponentApplicationVariablesService,
        useValue: {
          getPublicApplicationVariables: async () => ({ REGION: 'eu' }),
        },
      },
    ],
  }).compile();

  return {
    service: testingModule.get(FrontComponentMcpAppService),
    tokenService: testingModule.get(FrontComponentMcpAppModuleTokenService),
  };
};

const parseModuleUrl = (moduleUrl: string) => {
  const url = new URL(moduleUrl);
  const [, , , workspaceId, frontComponentId, version, moduleFileName] =
    url.pathname.split('/');

  return {
    url,
    workspaceId,
    frontComponentId,
    version,
    moduleFileName,
    token: url.searchParams.get('token') ?? '',
  };
};

describe('FrontComponentMcpAppService', () => {
  it('should open a session that carries the component URL', async () => {
    const { service } = await setup();

    const session = await service.createSession({
      workspaceId: WORKSPACE.id,
      frontComponent: FRONT_COMPONENT,
      userId: '20202020-0000-4000-8000-000000000005',
      userWorkspaceId: '20202020-0000-4000-8000-000000000006',
      limits: [],
    });

    expect(session).toEqual({
      userId: '20202020-0000-4000-8000-000000000005',
      applicationAccessToken: 'application-access-token',
      applicationVariables: { REGION: 'eu' },
      frontComponentUrl: await service.buildFrontComponentUrl({
        workspaceId: WORKSPACE.id,
        frontComponent: FRONT_COMPONENT,
      }),
    });
  });

  it('should build a component URL on the module route that carries a valid token', async () => {
    const { service, tokenService } = await setup();

    const componentUrl = parseModuleUrl(
      await service.buildFrontComponentUrl({
        workspaceId: WORKSPACE.id,
        frontComponent: FRONT_COMPONENT,
      }),
    );

    expect(componentUrl.url.origin).toBe('https://api.twenty.com');
    expect(componentUrl.url.pathname).toMatch(
      /^\/file\/front-component-modules\//,
    );
    expect(componentUrl).toMatchObject({
      workspaceId: WORKSPACE.id,
      frontComponentId: FRONT_COMPONENT.id,
      moduleFileName: 'component.mjs',
    });
    expect(
      tokenService.isTokenValid({
        workspaceId: WORKSPACE.id,
        frontComponentId: FRONT_COMPONENT.id,
        token: componentUrl.token,
      }),
    ).toBe(true);
  });

  it('should point the component imports at its sibling modules, token included', async () => {
    const { service } = await setup();
    const { token, version } = parseModuleUrl(
      await service.buildFrontComponentUrl({
        workspaceId: WORKSPACE.id,
        frontComponent: FRONT_COMPONENT,
      }),
    );

    const { moduleBuffer, isCurrentVersion } = await service.readModule({
      workspaceId: WORKSPACE.id,
      frontComponentId: FRONT_COMPONENT.id,
      version,
      token,
      moduleFileName: 'component.mjs',
    });

    const tokenQuery = new URLSearchParams({ token }).toString();

    expect(isCurrentVersion).toBe(true);
    expect(moduleBuffer.toString()).toBe(
      [
        `import { React } from './shared-dependencies.mjs?${tokenQuery}';`,
        `import { CoreApiClient } from './twenty-client-sdk-core.mjs?${tokenQuery}';`,
        `import { MetadataApiClient } from './twenty-client-sdk-metadata.mjs?${tokenQuery}';`,
        `console.log('twenty-client-sdk/core');`,
      ].join('\n'),
    );
  });

  it('should serve the sibling modules the component imports', async () => {
    const { service } = await setup();
    const readModule = async (
      moduleFileName:
        | 'shared-dependencies.mjs'
        | 'twenty-client-sdk-core.mjs'
        | 'twenty-client-sdk-metadata.mjs',
    ) =>
      (
        await service.readModule({
          workspaceId: WORKSPACE.id,
          frontComponentId: FRONT_COMPONENT.id,
          version: 'any',
          token: 'any',
          moduleFileName,
        })
      ).moduleBuffer.toString();

    expect(await readModule('shared-dependencies.mjs')).toBe(
      SHARED_DEPENDENCIES_SOURCE,
    );
    expect(await readModule('twenty-client-sdk-core.mjs')).toBe(
      'export const core = true;',
    );
    expect(await readModule('twenty-client-sdk-metadata.mjs')).toBe(
      'export const metadata = true;',
    );
  });

  it('should move to a new version when a module the component loads changes', async () => {
    const buildVersion = async (application: ApplicationFixture) =>
      parseModuleUrl(
        await (
          await setup({ application })
        ).service.buildFrontComponentUrl({
          workspaceId: WORKSPACE.id,
          frontComponent: FRONT_COMPONENT,
        }),
      ).version;

    const version = await buildVersion(buildApplication());

    expect(await buildVersion(buildApplication())).toBe(version);
    expect(
      await buildVersion(
        buildApplication({
          frontComponentSharedDependenciesChecksum: 'other-checksum',
        }),
      ),
    ).not.toBe(version);
    expect(
      await buildVersion(
        buildApplication({ sdkClientCoreChecksum: 'other-checksum' }),
      ),
    ).not.toBe(version);
  });

  it('should serve the current module, uncached, for an outdated version', async () => {
    const { service } = await setup();

    const { isCurrentVersion } = await service.readModule({
      workspaceId: WORKSPACE.id,
      frontComponentId: FRONT_COMPONENT.id,
      version: 'outdated',
      token: 'any',
      moduleFileName: 'component.mjs',
    });

    expect(isCurrentVersion).toBe(false);
  });

  it.each<
    [string, Parameters<typeof setup>[0], FrontComponentMcpAppModuleFileName]
  >([
    ['while MCP Apps are off', { isMcpAppsEnabled: false }, 'component.mjs'],
    [
      'for the SDK client of a component that does not use it',
      { frontComponent: { ...FRONT_COMPONENT, usesSdkClient: false } },
      'twenty-client-sdk-core.mjs',
    ],
    [
      'for shared dependencies the application does not have',
      {
        application: buildApplication({
          frontComponentSharedDependenciesBuiltPath: null,
        }),
      },
      'shared-dependencies.mjs',
    ],
  ])('should refuse a module %s', async (_, setupOptions, moduleFileName) => {
    const { service } = await setup(setupOptions);

    await expect(
      service.readModule({
        workspaceId: WORKSPACE.id,
        frontComponentId: FRONT_COMPONENT.id,
        version: 'any',
        token: 'any',
        moduleFileName,
      }),
    ).rejects.toThrow(FrontComponentException);
  });

  it('should build a document that loads the front runtime and holds no token', async () => {
    const { service } = await setup({
      functionsBaseUrl: 'https://acme.twenty.app',
    });

    const document = await service.buildDocument({
      workspace: WORKSPACE,
      frontComponent: FRONT_COMPONENT,
    });

    expect(document).toMatchObject({
      uri: `ui://front-components/${FRONT_COMPONENT.id}`,
      connectDomains: ['https://api.twenty.com', 'https://acme.twenty.app'],
      resourceDomains: ['https://app.twenty.com', 'https://api.twenty.com'],
    });
    expect(document.html).toContain(
      '<script defer src="https://app.twenty.com/assets/front-component-mcp-app-runtime.js"></script>',
    );
    expect(document.html).not.toContain('token');
  });

  it.each([
    ['with a functions domain', 'https://acme.twenty.app'],
    ['without a functions domain', undefined],
  ])(
    'should write a boot config the runtime accepts %s',
    async (_, functionsBaseUrl) => {
      const { service } = await setup({ functionsBaseUrl });

      const { html } = await service.buildDocument({
        workspace: WORKSPACE,
        frontComponent: FRONT_COMPONENT,
      });

      const bootConfigJson = html.match(
        new RegExp(
          `<script type="application/json" id="${FRONT_COMPONENT_MCP_APP_BOOT_CONFIG_ELEMENT_ID}">(.*?)</script>`,
        ),
      )?.[1];

      expect(
        frontComponentMcpAppBootConfigSchema.parse(
          JSON.parse(bootConfigJson ?? ''),
        ),
      ).toEqual({
        frontComponentId: FRONT_COMPONENT.id,
        apiUrl: 'https://api.twenty.com',
        functionsBaseUrl,
        workspaceUrl: 'https://acme.twenty.com/',
      });
    },
  );
});
