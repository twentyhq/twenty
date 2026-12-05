import { Injectable } from '@nestjs/common';

import { FRONT_COMPONENT_SHARED_DEPENDENCIES_IMPORT_SPECIFIER } from 'twenty-shared/application';
import { FileFolder } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { InjectCacheStorage } from 'src/engine/core-modules/cache-storage/decorators/cache-storage.decorator';
import { CacheStorageService } from 'src/engine/core-modules/cache-storage/services/cache-storage.service';
import { CacheStorageNamespace } from 'src/engine/core-modules/cache-storage/types/cache-storage-namespace.enum';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { WorkspaceDomainsService } from 'src/engine/core-modules/domain/workspace-domains/services/workspace-domains.service';
import { FileStorageService } from 'src/engine/core-modules/file-storage/services/file-storage.service';
import { SdkClientArchiveService } from 'src/engine/core-modules/sdk-client/sdk-client-archive.service';
import { buildServedSdkClientCoreChecksum } from 'src/engine/core-modules/sdk-client/utils/build-served-sdk-client-core-checksum.util';
import { getInstalledSdkMetadataModule } from 'src/engine/core-modules/sdk-client/utils/get-installed-sdk-metadata-module.util';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { type FlatWorkspace } from 'src/engine/core-modules/workspace/types/flat-workspace.type';
import { type FrontComponentDTO } from 'src/engine/metadata-modules/front-component/dtos/front-component.dto';
import { type FrontComponentMcpAppDocument } from 'src/engine/metadata-modules/front-component/mcp-app/types/front-component-mcp-app-document.type';
import { type FrontComponentMcpAppRuntime } from 'src/engine/metadata-modules/front-component/mcp-app/types/front-component-mcp-app-runtime.type';
import { buildFrontComponentMcpAppHtml } from 'src/engine/metadata-modules/front-component/mcp-app/utils/build-front-component-mcp-app-html.util';
import { buildFrontComponentMcpAppResourceUri } from 'src/engine/metadata-modules/front-component/mcp-app/utils/build-front-component-mcp-app-resource-uri.util';
import { computeFrontComponentMcpAppDocumentChecksum } from 'src/engine/metadata-modules/front-component/mcp-app/utils/compute-front-component-mcp-app-document-checksum.util';
import { getFrontComponentMcpAppRuntime } from 'src/engine/metadata-modules/front-component/mcp-app/utils/get-front-component-mcp-app-runtime.util';
import { linkFrontComponentMcpAppScript } from 'src/engine/metadata-modules/front-component/mcp-app/utils/link-front-component-mcp-app-script.util';
import { streamToBuffer } from 'src/utils/stream-to-buffer';

const LINKED_SCRIPT_CACHE_TTL_MS = 24 * 60 * 60_000;

type FrontComponentMcpAppFrontComponent = Pick<
  FrontComponentDTO,
  | 'id'
  | 'name'
  | 'applicationId'
  | 'builtComponentPath'
  | 'builtComponentChecksum'
  | 'usesSdkClient'
>;

type FrontComponentMcpAppScriptInputs = {
  workspaceId: string;
  frontComponent: FrontComponentMcpAppFrontComponent;
  application: FlatApplication;
  runtime: FrontComponentMcpAppRuntime;
};

@Injectable()
export class FrontComponentMcpAppService {
  constructor(
    @InjectCacheStorage(CacheStorageNamespace.EngineFrontComponentMcpApp)
    private readonly cacheStorage: CacheStorageService,
    private readonly applicationService: ApplicationService,
    private readonly fileStorageService: FileStorageService,
    private readonly sdkClientArchiveService: SdkClientArchiveService,
    private readonly workspaceDomainsService: WorkspaceDomainsService,
    private readonly twentyConfigService: TwentyConfigService,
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
    const { application, runtime, documentChecksum } =
      await this.resolveDocumentInputs({
        workspaceId: workspace.id,
        frontComponent,
      });

    const [script, functionsBaseUrl] = await Promise.all([
      this.getLinkedScript({
        workspaceId: workspace.id,
        frontComponent,
        application,
        runtime,
        documentChecksum,
      }),
      this.workspaceDomainsService.buildApplicationFunctionsBaseUrl({
        workspace,
        flatApplication: application,
      }),
    ]);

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
        stylesheet: runtime.stylesheet,
        script,
      }),
      connectDomains: isDefined(functionsBaseUrl)
        ? [apiOrigin, new URL(functionsBaseUrl).origin]
        : [apiOrigin],
      resourceDomains: [apiOrigin],
    };
  }

  private async resolveDocumentInputs({
    workspaceId,
    frontComponent,
  }: {
    workspaceId: string;
    frontComponent: FrontComponentMcpAppFrontComponent;
  }): Promise<{
    application: FlatApplication;
    runtime: FrontComponentMcpAppRuntime;
    documentChecksum: string;
  }> {
    const [application, runtime] = await Promise.all([
      this.applicationService.findInstalledFlatApplicationOrThrow({
        applicationId: frontComponent.applicationId,
        workspaceId,
      }),
      getFrontComponentMcpAppRuntime(),
    ]);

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
      runtime,
      documentChecksum: computeFrontComponentMcpAppDocumentChecksum({
        runtimeChecksum: runtime.checksum,
        builtComponentChecksum: frontComponent.builtComponentChecksum,
        sharedDependenciesChecksum:
          application.frontComponentSharedDependenciesChecksum,
        sdkClientChecksums,
      }),
    };
  }

  // Linking bundles a megabyte of runtime, so each document is linked once for every pod
  private async getLinkedScript({
    documentChecksum,
    ...scriptInputs
  }: FrontComponentMcpAppScriptInputs & {
    documentChecksum: string;
  }): Promise<string> {
    const cacheKey = `${scriptInputs.workspaceId}:${scriptInputs.frontComponent.id}:${documentChecksum}`;
    const cachedScript = await this.cacheStorage.get<string>(cacheKey);

    if (isDefined(cachedScript)) {
      return cachedScript;
    }

    const script = await this.linkScript(scriptInputs);

    await this.cacheStorage.set(cacheKey, script, LINKED_SCRIPT_CACHE_TTL_MS);

    return script;
  }

  private async linkScript({
    workspaceId,
    frontComponent,
    application,
    runtime,
  }: FrontComponentMcpAppScriptInputs): Promise<string> {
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
      runtime: runtime.source,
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
