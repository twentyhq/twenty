import { Injectable } from '@nestjs/common';

import {
  FRONT_COMPONENT_SHARED_DEPENDENCIES_IMPORT_SPECIFIER,
  type FrontComponentMcpAppSession,
} from 'twenty-shared/application';
import { FileFolder } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { ApplicationTokenService } from 'src/engine/core-modules/auth/token/services/application-token.service';
import { WorkspaceDomainsService } from 'src/engine/core-modules/domain/workspace-domains/services/workspace-domains.service';
import { FileStorageService } from 'src/engine/core-modules/file-storage/services/file-storage.service';
import { SdkClientArchiveService } from 'src/engine/core-modules/sdk-client/sdk-client-archive.service';
import { buildServedSdkClientCoreChecksum } from 'src/engine/core-modules/sdk-client/utils/build-served-sdk-client-core-checksum.util';
import { getInstalledSdkMetadataModule } from 'src/engine/core-modules/sdk-client/utils/get-installed-sdk-metadata-module.util';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { type FlatWorkspace } from 'src/engine/core-modules/workspace/types/flat-workspace.type';
import { type FrontComponentDTO } from 'src/engine/metadata-modules/front-component/dtos/front-component.dto';
import { FrontComponentApplicationVariablesService } from 'src/engine/metadata-modules/front-component/services/front-component-application-variables.service';
import FRONT_COMPONENT_MCP_APP_RUNTIME from 'src/engine/metadata-modules/front-component/mcp-app/constants/generated/front-component-mcp-app-runtime.json';
import { type FrontComponentMcpAppDocument } from 'src/engine/metadata-modules/front-component/mcp-app/types/front-component-mcp-app-document.type';
import { buildFrontComponentMcpAppHtml } from 'src/engine/metadata-modules/front-component/mcp-app/utils/build-front-component-mcp-app-html.util';
import { buildFrontComponentMcpAppResourceUri } from 'src/engine/metadata-modules/front-component/mcp-app/utils/build-front-component-mcp-app-resource-uri.util';
import { computeFrontComponentMcpAppDocumentChecksum } from 'src/engine/metadata-modules/front-component/mcp-app/utils/compute-front-component-mcp-app-document-checksum.util';
import { linkFrontComponentMcpAppScript } from 'src/engine/metadata-modules/front-component/mcp-app/utils/link-front-component-mcp-app-script.util';
import {
  FrontComponentException,
  FrontComponentExceptionCode,
} from 'src/engine/metadata-modules/front-component/front-component.exception';
import { PromiseMemoizer } from 'src/engine/twenty-orm/storage/promise-memoizer.storage';
import { streamToBuffer } from 'src/utils/stream-to-buffer';

const LINKED_SCRIPT_CACHE_TTL_MS = 10 * 60_000;

type FrontComponentMcpAppFrontComponent = Pick<
  FrontComponentDTO,
  | 'id'
  | 'name'
  | 'applicationId'
  | 'builtComponentPath'
  | 'builtComponentChecksum'
  | 'usesSdkClient'
>;

@Injectable()
export class FrontComponentMcpAppService {
  private readonly linkedScriptMemoizer = new PromiseMemoizer<string>(
    LINKED_SCRIPT_CACHE_TTL_MS,
  );

  constructor(
    private readonly applicationService: ApplicationService,
    private readonly fileStorageService: FileStorageService,
    private readonly sdkClientArchiveService: SdkClientArchiveService,
    private readonly workspaceDomainsService: WorkspaceDomainsService,
    private readonly twentyConfigService: TwentyConfigService,
    private readonly applicationTokenService: ApplicationTokenService,
    private readonly frontComponentApplicationVariablesService: FrontComponentApplicationVariablesService,
  ) {}

  async buildResourceUri({
    workspaceId,
    frontComponent,
  }: {
    workspaceId: string;
    frontComponent: FrontComponentMcpAppFrontComponent;
  }): Promise<string> {
    const { documentChecksum } = await this.resolveDocumentInputs({
      workspaceId,
      frontComponent,
    });

    return buildFrontComponentMcpAppResourceUri({
      frontComponentId: frontComponent.id,
      documentChecksum,
    });
  }

  async buildDocument({
    workspace,
    frontComponent,
  }: {
    workspace: FlatWorkspace;
    frontComponent: FrontComponentMcpAppFrontComponent;
  }): Promise<FrontComponentMcpAppDocument> {
    const { application, documentChecksum } = await this.resolveDocumentInputs({
      workspaceId: workspace.id,
      frontComponent,
    });

    const [script, functionsBaseUrl] = await Promise.all([
      this.linkedScriptMemoizer.memoizePromiseAndExecute(
        `${workspace.id}-${frontComponent.id}-${documentChecksum}`,
        () =>
          this.linkScript({
            workspaceId: workspace.id,
            frontComponent,
            application,
          }),
      ),
      this.workspaceDomainsService.buildApplicationFunctionsBaseUrl({
        workspace,
        flatApplication: application,
      }),
    ]);

    if (!isDefined(script)) {
      throw new FrontComponentException(
        `Front component "${frontComponent.id}" could not be linked`,
        FrontComponentExceptionCode.FRONT_COMPONENT_NOT_READY,
      );
    }

    const apiUrl = this.twentyConfigService.get('SERVER_URL');
    const apiOrigin = new URL(apiUrl).origin;

    return {
      uri: buildFrontComponentMcpAppResourceUri({
        frontComponentId: frontComponent.id,
        documentChecksum,
      }),
      html: buildFrontComponentMcpAppHtml({
        title: frontComponent.name,
        bootConfig: {
          frontComponentId: frontComponent.id,
          apiUrl,
          functionsBaseUrl: functionsBaseUrl ?? null,
          workspaceUrl: this.workspaceDomainsService
            .buildWorkspaceURL({ workspace })
            .toString(),
        },
        stylesheet: FRONT_COMPONENT_MCP_APP_RUNTIME.stylesheet,
        script,
      }),
      connectDomains: isDefined(functionsBaseUrl)
        ? [apiOrigin, new URL(functionsBaseUrl).origin]
        : [apiOrigin],
      resourceDomains: [apiOrigin],
    };
  }

  async createSession({
    workspaceId,
    frontComponent,
    userId,
    userWorkspaceId,
  }: {
    workspaceId: string;
    frontComponent: Pick<FrontComponentDTO, 'applicationId'>;
    userId: string;
    userWorkspaceId: string;
  }): Promise<FrontComponentMcpAppSession> {
    const [{ applicationAccessToken }, applicationVariables] =
      await Promise.all([
        this.applicationTokenService.generateApplicationTokenPair({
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
      ]);

    return {
      userId,
      applicationAccessToken: applicationAccessToken.token,
      applicationVariables,
    };
  }

  private async resolveDocumentInputs({
    workspaceId,
    frontComponent,
  }: {
    workspaceId: string;
    frontComponent: FrontComponentMcpAppFrontComponent;
  }): Promise<{ application: FlatApplication; documentChecksum: string }> {
    const application =
      await this.applicationService.findInstalledFlatApplicationOrThrow({
        applicationId: frontComponent.applicationId,
        workspaceId,
      });

    const sdkClientChecksums = frontComponent.usesSdkClient
      ? {
          core: buildServedSdkClientCoreChecksum(
            application.sdkClientCoreChecksum,
          ),
          metadata: (await getInstalledSdkMetadataModule()).checksum,
        }
      : null;

    return {
      application,
      documentChecksum: computeFrontComponentMcpAppDocumentChecksum({
        builtComponentChecksum: frontComponent.builtComponentChecksum,
        sharedDependenciesChecksum:
          application.frontComponentSharedDependenciesChecksum,
        sdkClientChecksums,
      }),
    };
  }

  private async linkScript({
    workspaceId,
    frontComponent,
    application,
  }: {
    workspaceId: string;
    frontComponent: FrontComponentMcpAppFrontComponent;
    application: FlatApplication;
  }): Promise<string> {
    const [frontComponentSource, sdkClient] = await Promise.all([
      this.readBuiltFile({
        workspaceId,
        application,
        resourcePath: frontComponent.builtComponentPath,
      }),
      frontComponent.usesSdkClient
        ? this.readSdkClientModules({ workspaceId, application })
        : null,
    ]);

    const sharedDependenciesBuiltPath =
      application.frontComponentSharedDependenciesBuiltPath;

    const sharedDependencies =
      isDefined(sharedDependenciesBuiltPath) &&
      frontComponentSource.includes(
        FRONT_COMPONENT_SHARED_DEPENDENCIES_IMPORT_SPECIFIER,
      )
        ? await this.readBuiltFile({
            workspaceId,
            application,
            resourcePath: sharedDependenciesBuiltPath,
          })
        : null;

    return linkFrontComponentMcpAppScript({
      frontComponent: frontComponentSource,
      sharedDependencies,
      sdkClient,
    });
  }

  private async readBuiltFile({
    workspaceId,
    application,
    resourcePath,
  }: {
    workspaceId: string;
    application: FlatApplication;
    resourcePath: string;
  }): Promise<string> {
    const stream = await this.fileStorageService.readFile({
      workspaceId,
      applicationUniversalIdentifier: application.universalIdentifier,
      fileFolder: FileFolder.BuiltFrontComponent,
      resourcePath,
    });

    return (await streamToBuffer(stream)).toString('utf8');
  }

  private async readSdkClientModules({
    workspaceId,
    application,
  }: {
    workspaceId: string;
    application: FlatApplication;
  }): Promise<{ core: string; metadata: string }> {
    const [coreModuleBuffer, { moduleBuffer: metadataModuleBuffer }] =
      await Promise.all([
        this.sdkClientArchiveService.getClientModuleFromArchive({
          workspaceId,
          applicationId: application.id,
          applicationUniversalIdentifier: application.universalIdentifier,
          moduleName: 'core',
        }),
        getInstalledSdkMetadataModule(),
      ]);

    return {
      core: coreModuleBuffer.toString('utf8'),
      metadata: metadataModuleBuffer.toString('utf8'),
    };
  }
}
