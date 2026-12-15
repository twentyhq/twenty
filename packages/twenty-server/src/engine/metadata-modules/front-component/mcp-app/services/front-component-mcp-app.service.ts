import { Injectable } from '@nestjs/common';

import { createHash } from 'crypto';

import {
  FRONT_COMPONENT_MCP_APP_RUNTIME_PATH,
  FRONT_COMPONENT_SHARED_DEPENDENCIES_IMPORT_SPECIFIER,
  type FrontComponentMcpAppSession,
  rewriteModuleImportSpecifiers,
  SDK_CLIENT_IMPORT_SPECIFIERS,
} from 'twenty-shared/application';
import { FeatureFlagKey, FileFolder } from 'twenty-shared/types';
import { assertUnreachable, isDefined } from 'twenty-shared/utils';

import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { ApplicationTokenService } from 'src/engine/core-modules/auth/token/services/application-token.service';
import { DomainServerConfigService } from 'src/engine/core-modules/domain/domain-server-config/services/domain-server-config.service';
import { WorkspaceDomainsService } from 'src/engine/core-modules/domain/workspace-domains/services/workspace-domains.service';
import { FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';
import {
  FileStorageException,
  FileStorageExceptionCode,
} from 'src/engine/core-modules/file-storage/interfaces/file-storage-exception';
import { FileStorageService } from 'src/engine/core-modules/file-storage/services/file-storage.service';
import { SdkClientArchiveService } from 'src/engine/core-modules/sdk-client/sdk-client-archive.service';
import { buildServedSdkClientCoreChecksum } from 'src/engine/core-modules/sdk-client/utils/build-served-sdk-client-core-checksum.util';
import { getInstalledSdkMetadataModule } from 'src/engine/core-modules/sdk-client/utils/get-installed-sdk-metadata-module.util';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { type FlatWorkspace } from 'src/engine/core-modules/workspace/types/flat-workspace.type';
import {
  FrontComponentException,
  FrontComponentExceptionCode,
} from 'src/engine/metadata-modules/front-component/front-component.exception';
import { FrontComponentService } from 'src/engine/metadata-modules/front-component/front-component.service';
import { FRONT_COMPONENT_MCP_APP_MODULE_FILE_NAMES } from 'src/engine/metadata-modules/front-component/mcp-app/constants/front-component-mcp-app-module-file-names.constant';
import { FRONT_COMPONENT_MCP_APP_MODULES_PATH } from 'src/engine/metadata-modules/front-component/mcp-app/constants/front-component-mcp-app-modules-path.constant';
import { FrontComponentMcpAppModuleTokenService } from 'src/engine/metadata-modules/front-component/mcp-app/services/front-component-mcp-app-module-token.service';
import { FrontComponentApplicationVariablesService } from 'src/engine/metadata-modules/front-component/services/front-component-application-variables.service';
import { type FrontComponentMcpAppDocument } from 'src/engine/metadata-modules/front-component/mcp-app/types/front-component-mcp-app-document.type';
import { type FrontComponentMcpAppFrontComponent } from 'src/engine/metadata-modules/front-component/mcp-app/types/front-component-mcp-app-front-component.type';
import { type FrontComponentMcpAppModuleFileName } from 'src/engine/metadata-modules/front-component/mcp-app/types/front-component-mcp-app-module-file-name.type';
import { buildFrontComponentMcpAppHtml } from 'src/engine/metadata-modules/front-component/mcp-app/utils/build-front-component-mcp-app-html.util';
import { buildFrontComponentMcpAppModuleRelativeUrl } from 'src/engine/metadata-modules/front-component/mcp-app/utils/build-front-component-mcp-app-module-relative-url.util';
import { buildFrontComponentMcpAppResourceUri } from 'src/engine/metadata-modules/front-component/mcp-app/utils/build-front-component-mcp-app-resource-uri.util';
import { streamToBuffer } from 'src/utils/stream-to-buffer';

@Injectable()
export class FrontComponentMcpAppService {
  constructor(
    private readonly applicationService: ApplicationService,
    private readonly frontComponentService: FrontComponentService,
    private readonly frontComponentMcpAppModuleTokenService: FrontComponentMcpAppModuleTokenService,
    private readonly featureFlagService: FeatureFlagService,
    private readonly fileStorageService: FileStorageService,
    private readonly sdkClientArchiveService: SdkClientArchiveService,
    private readonly domainServerConfigService: DomainServerConfigService,
    private readonly workspaceDomainsService: WorkspaceDomainsService,
    private readonly twentyConfigService: TwentyConfigService,
    private readonly applicationTokenService: ApplicationTokenService,
    private readonly frontComponentApplicationVariablesService: FrontComponentApplicationVariablesService,
  ) {}

  buildPreviewDocument(workspace: FlatWorkspace) {
    const runtimeUrl = this.domainServerConfigService.buildBaseUrl({
      pathname: FRONT_COMPONENT_MCP_APP_RUNTIME_PATH,
    });
    const workspaceUrl = this.workspaceDomainsService.buildWorkspaceURL({
      workspace,
    });

    return {
      html: buildFrontComponentMcpAppHtml({
        title: 'Review component',
        bootConfig: { preview: true, workspaceUrl: workspaceUrl.toString() },
        runtimeUrl: runtimeUrl.toString(),
      }),
      resourceDomains: [runtimeUrl.origin],
      frameDomains: [workspaceUrl.origin],
    };
  }

  // Hosts cache the document, so it must hold nothing that expires or depends on the reader
  async buildDocument({
    workspace,
    frontComponent,
  }: {
    workspace: Pick<
      FlatWorkspace,
      'id' | 'subdomain' | 'customDomain' | 'isCustomDomainEnabled'
    >;
    frontComponent: FrontComponentMcpAppFrontComponent;
  }): Promise<FrontComponentMcpAppDocument> {
    const application =
      await this.applicationService.findInstalledFlatApplicationOrThrow({
        applicationId: frontComponent.applicationId,
        workspaceId: workspace.id,
      });

    const functionsBaseUrl =
      await this.workspaceDomainsService.buildApplicationFunctionsBaseUrl({
        workspace,
        flatApplication: application,
      });

    const apiUrl = this.twentyConfigService.get('SERVER_URL');
    const apiOrigin = new URL(apiUrl).origin;
    const runtimeUrl = this.domainServerConfigService.buildBaseUrl({
      pathname: FRONT_COMPONENT_MCP_APP_RUNTIME_PATH,
    });

    return {
      uri: buildFrontComponentMcpAppResourceUri(frontComponent.id),
      html: buildFrontComponentMcpAppHtml({
        title: frontComponent.name,
        bootConfig: {
          frontComponentId: frontComponent.id,
          apiUrl,
          functionsBaseUrl,
          workspaceUrl: this.workspaceDomainsService
            .buildWorkspaceURL({ workspace })
            .toString(),
        },
        runtimeUrl: runtimeUrl.toString(),
      }),
      connectDomains: [
        ...new Set([
          apiOrigin,
          ...(isDefined(functionsBaseUrl)
            ? [new URL(functionsBaseUrl).origin]
            : []),
        ]),
      ],
      resourceDomains: [...new Set([runtimeUrl.origin, apiOrigin])],
    };
  }

  async createSession({
    workspaceId,
    frontComponent,
    userId,
    userWorkspaceId,
  }: {
    workspaceId: string;
    frontComponent: FrontComponentMcpAppFrontComponent;
    userId: string;
    userWorkspaceId: string;
  }): Promise<FrontComponentMcpAppSession> {
    const [applicationAccessToken, applicationVariables, frontComponentUrl] =
      await Promise.all([
        this.applicationTokenService.generateApplicationAccessToken({
          workspaceId,
          applicationId: frontComponent.applicationId,
          userWorkspaceId,
          userId,
        }),
        this.frontComponentApplicationVariablesService.getPublicApplicationVariables(
          {
            workspaceId,
            applicationId: frontComponent.applicationId,
            userWorkspaceId,
          },
        ),
        this.buildFrontComponentUrl({ workspaceId, frontComponent }),
      ]);

    return {
      userId,
      applicationAccessToken: applicationAccessToken.token,
      applicationVariables,
      frontComponentUrl,
    };
  }

  async buildFrontComponentUrl({
    workspaceId,
    frontComponent,
  }: {
    workspaceId: string;
    frontComponent: FrontComponentMcpAppFrontComponent;
  }): Promise<string> {
    const application =
      await this.applicationService.findInstalledFlatApplicationOrThrow({
        applicationId: frontComponent.applicationId,
        workspaceId,
      });

    const version = await this.computeModuleVersion({
      frontComponent,
      application,
    });

    const token = this.frontComponentMcpAppModuleTokenService.createToken({
      workspaceId,
      frontComponentId: frontComponent.id,
    });

    return new URL(
      buildFrontComponentMcpAppModuleRelativeUrl({
        moduleFileName: FRONT_COMPONENT_MCP_APP_MODULE_FILE_NAMES.component,
        token,
      }),
      `${this.twentyConfigService.get('SERVER_URL')}/${FRONT_COMPONENT_MCP_APP_MODULES_PATH}/${workspaceId}/${frontComponent.id}/${version}/`,
    ).toString();
  }

  // Checks the install on every read, so uninstalling an app stops its modules being served
  async readModule({
    workspaceId,
    frontComponentId,
    version,
    token,
    moduleFileName,
  }: {
    workspaceId: string;
    frontComponentId: string;
    version: string;
    token: string;
    moduleFileName: FrontComponentMcpAppModuleFileName;
  }): Promise<{ moduleBuffer: Buffer; isCurrentVersion: boolean }> {
    if (!(await this.isEnabled(workspaceId))) {
      throw new FrontComponentException(
        'MCP Apps are not enabled for this workspace',
        FrontComponentExceptionCode.FRONT_COMPONENT_NOT_FOUND,
      );
    }

    const frontComponent = await this.frontComponentService.findByIdOrThrow(
      frontComponentId,
      workspaceId,
    );

    const application =
      await this.applicationService.findInstalledFlatApplicationOrThrow({
        applicationId: frontComponent.applicationId,
        workspaceId,
      });

    const [moduleBuffer, currentVersion] = await Promise.all([
      this.readModuleBuffer({
        workspaceId,
        token,
        moduleFileName,
        frontComponent,
        application,
      }),
      this.computeModuleVersion({ frontComponent, application }),
    ]);

    return { moduleBuffer, isCurrentVersion: version === currentVersion };
  }

  isEnabled(workspaceId: string): Promise<boolean> {
    return this.featureFlagService.isFeatureEnabled(
      FeatureFlagKey.IS_MCP_APPS_ENABLED,
      workspaceId,
    );
  }

  private async readModuleBuffer({
    workspaceId,
    token,
    moduleFileName,
    frontComponent,
    application,
  }: {
    workspaceId: string;
    token: string;
    moduleFileName: FrontComponentMcpAppModuleFileName;
    frontComponent: FrontComponentMcpAppFrontComponent;
    application: Pick<
      FlatApplication,
      'id' | 'universalIdentifier' | 'frontComponentSharedDependenciesBuiltPath'
    >;
  }): Promise<Buffer> {
    switch (moduleFileName) {
      case FRONT_COMPONENT_MCP_APP_MODULE_FILE_NAMES.component: {
        const componentSource = await this.readBuiltFileOrThrow({
          workspaceId,
          application,
          resourcePath: frontComponent.builtComponentPath,
        });

        return Buffer.from(
          rewriteModuleImportSpecifiers({
            source: componentSource.toString('utf8'),
            urlBySpecifier: this.buildModuleUrlByImportSpecifier(token),
          }),
        );
      }
      case FRONT_COMPONENT_MCP_APP_MODULE_FILE_NAMES.sharedDependencies: {
        const sharedDependenciesBuiltPath =
          application.frontComponentSharedDependenciesBuiltPath;

        if (!isDefined(sharedDependenciesBuiltPath)) {
          throw new FrontComponentException(
            'The application has no shared dependencies bundle',
            FrontComponentExceptionCode.FRONT_COMPONENT_NOT_FOUND,
          );
        }

        return this.readBuiltFileOrThrow({
          workspaceId,
          application,
          resourcePath: sharedDependenciesBuiltPath,
        });
      }
      case FRONT_COMPONENT_MCP_APP_MODULE_FILE_NAMES.sdkClientCore:
        this.assertUsesSdkClient(frontComponent);

        return this.sdkClientArchiveService.getClientModuleFromArchive({
          workspaceId,
          applicationId: application.id,
          applicationUniversalIdentifier: application.universalIdentifier,
          moduleName: 'core',
        });
      case FRONT_COMPONENT_MCP_APP_MODULE_FILE_NAMES.sdkClientMetadata:
        this.assertUsesSdkClient(frontComponent);

        return (await getInstalledSdkMetadataModule()).moduleBuffer;
      default:
        return assertUnreachable(moduleFileName);
    }
  }

  private buildModuleUrlByImportSpecifier(
    token: string,
  ): Record<string, string> {
    const buildModuleUrl = (
      moduleFileName: FrontComponentMcpAppModuleFileName,
    ) => buildFrontComponentMcpAppModuleRelativeUrl({ moduleFileName, token });

    return {
      [FRONT_COMPONENT_SHARED_DEPENDENCIES_IMPORT_SPECIFIER]: buildModuleUrl(
        FRONT_COMPONENT_MCP_APP_MODULE_FILE_NAMES.sharedDependencies,
      ),
      [SDK_CLIENT_IMPORT_SPECIFIERS.core]: buildModuleUrl(
        FRONT_COMPONENT_MCP_APP_MODULE_FILE_NAMES.sdkClientCore,
      ),
      [SDK_CLIENT_IMPORT_SPECIFIERS.metadata]: buildModuleUrl(
        FRONT_COMPONENT_MCP_APP_MODULE_FILE_NAMES.sdkClientMetadata,
      ),
    };
  }

  private assertUsesSdkClient(
    frontComponent: FrontComponentMcpAppFrontComponent,
  ): void {
    if (!frontComponent.usesSdkClient) {
      throw new FrontComponentException(
        'The front component does not use the SDK client',
        FrontComponentExceptionCode.FRONT_COMPONENT_NOT_FOUND,
      );
    }
  }

  // Changes whenever a module the component loads changes, so hosts can cache each version for good
  private async computeModuleVersion({
    frontComponent,
    application,
  }: {
    frontComponent: FrontComponentMcpAppFrontComponent;
    application: Pick<
      FlatApplication,
      'sdkClientCoreChecksum' | 'frontComponentSharedDependenciesChecksum'
    >;
  }): Promise<string> {
    const sdkClientChecksums = frontComponent.usesSdkClient
      ? [
          buildServedSdkClientCoreChecksum(application.sdkClientCoreChecksum),
          (await getInstalledSdkMetadataModule()).checksum,
        ]
      : null;

    return createHash('sha256')
      .update(
        JSON.stringify([
          frontComponent.builtComponentChecksum,
          application.frontComponentSharedDependenciesChecksum,
          sdkClientChecksums,
        ]),
      )
      .digest('base64url');
  }

  private async readBuiltFileOrThrow({
    workspaceId,
    application,
    resourcePath,
  }: {
    workspaceId: string;
    application: Pick<FlatApplication, 'universalIdentifier'>;
    resourcePath: string;
  }): Promise<Buffer> {
    try {
      const stream = await this.fileStorageService.readFile({
        workspaceId,
        applicationUniversalIdentifier: application.universalIdentifier,
        fileFolder: FileFolder.BuiltFrontComponent,
        resourcePath,
      });

      return await streamToBuffer(stream);
    } catch (error) {
      if (
        error instanceof FileStorageException &&
        error.code === FileStorageExceptionCode.FILE_NOT_FOUND
      ) {
        throw new FrontComponentException(
          'Front component built file not found',
          FrontComponentExceptionCode.FRONT_COMPONENT_NOT_FOUND,
        );
      }

      throw error;
    }
  }
}
