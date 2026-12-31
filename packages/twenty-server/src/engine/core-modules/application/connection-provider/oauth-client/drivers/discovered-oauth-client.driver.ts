import { Injectable } from '@nestjs/common';

import { msg } from '@lingui/core/macro';
import {
  checkResourceAllowed,
  discoverAuthorizationServerMetadata,
  discoverOAuthProtectedResourceMetadata,
  type FetchLike,
  isHttpsUrl,
  type OAuthClientInformationFull,
  type OAuthDiscoveryState,
  type OAuthProtectedResourceMetadata,
  registerClient,
  resourceUrlFromServerUrl,
} from '@modelcontextprotocol/client';
import isEqual from 'lodash.isequal';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { ConnectionProviderExceptionCode } from 'src/engine/core-modules/application/connection-provider/connection-provider-exception-code.enum';
import { ConnectionProviderException } from 'src/engine/core-modules/application/connection-provider/connection-provider.exception';
import {
  ConnectionProviderDiscoveredOAuthClientService,
  type OAuthDiscoveryClientToSave,
} from 'src/engine/core-modules/application/connection-provider/oauth-discovery/services/connection-provider-discovered-oauth-client.service';
import {
  type OAuthClientDriver,
  type OAuthClientDriverArgs,
} from 'src/engine/core-modules/application/connection-provider/oauth-client/types/oauth-client-driver.type';
import { type OAuthDiscoveryStoredClient } from 'src/engine/core-modules/application/connection-provider/oauth-discovery/types/oauth-discovery-stored-client.type';
import { buildOAuthDiscoveryClientMetadataUrl } from 'src/engine/core-modules/application/connection-provider/oauth-discovery/utils/build-oauth-discovery-client-metadata-url.util';
import { buildOAuthDiscoveryClientMetadata } from 'src/engine/core-modules/application/connection-provider/oauth-discovery/utils/build-oauth-discovery-client-metadata.util';
import { isStoredOAuthClientUsable } from 'src/engine/core-modules/application/connection-provider/oauth-discovery/utils/is-stored-oauth-client-usable.util';
import { probeProtectedResource } from 'src/engine/core-modules/application/connection-provider/oauth-discovery/utils/probe-protected-resource.util';
import { resolveTokenEndpointAuthMethod } from 'src/engine/core-modules/application/connection-provider/oauth-discovery/utils/resolve-token-endpoint-auth-method.util';
import { type ResolvedOAuthClient } from 'src/engine/core-modules/application/connection-provider/types/resolved-oauth-client.type';
import {
  assertOAuthDiscoveryProvider,
  type OAuthDiscoveryConnectionProvider,
} from 'src/engine/core-modules/application/connection-provider/utils/assert-oauth-discovery-provider.util';
import { buildAppOAuthCallbackUrl } from 'src/engine/core-modules/application/connection-provider/utils/build-callback-url.util';
import { SecureHttpClientService } from 'src/engine/core-modules/secure-http-client/secure-http-client.service';
import { DomainServerConfigService } from 'src/engine/core-modules/domain/domain-server-config/services/domain-server-config.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';

const OAUTH_DISCOVERY_REQUEST_TIMEOUT_MS = 15_000;

type DiscoveryTarget = {
  provider: Pick<
    OAuthDiscoveryConnectionProvider,
    'id' | 'displayName' | 'oauthDiscoveryConfig'
  >;
  workspaceId: string;
};

const buildOAuthDiscoveryFailedException = ({
  provider,
  reason,
}: {
  provider: DiscoveryTarget['provider'];
  reason: string;
}): ConnectionProviderException => {
  const providerName = provider.displayName;

  return new ConnectionProviderException(
    `OAuth discovery of connection provider ${provider.id} failed: ${reason}`,
    ConnectionProviderExceptionCode.OAUTH_DISCOVERY_FAILED,
    {
      userFriendlyMessage: msg`We could not connect to ${providerName}. Try again, or contact support if it keeps failing.`,
    },
  );
};

const requestProviderOrThrow = async <TResult>({
  provider,
  request,
}: {
  provider: DiscoveryTarget['provider'];
  request: () => Promise<TResult>;
}): Promise<TResult> => {
  try {
    return await request();
  } catch (error) {
    throw buildOAuthDiscoveryFailedException({
      provider,
      reason: error instanceof Error ? error.message : String(error),
    });
  }
};

@Injectable()
export class DiscoveredOAuthClientDriver implements OAuthClientDriver {
  constructor(
    private readonly discoveredOAuthClientService: ConnectionProviderDiscoveredOAuthClientService,
    private readonly secureHttpClientService: SecureHttpClientService,
    private readonly twentyConfigService: TwentyConfigService,
    private readonly domainServerConfigService: DomainServerConfigService,
  ) {}

  async resolveForAuthorization(
    args: OAuthClientDriverArgs,
  ): Promise<ResolvedOAuthClient> {
    const target = this.toDiscoveryTarget(args);
    const fetchFunction = this.buildFetch(target.workspaceId);
    const { resourceMetadataUrl, scope } = await requestProviderOrThrow({
      provider: target.provider,
      request: () =>
        probeProtectedResource({
          resourceUrl: target.provider.oauthDiscoveryConfig.resourceUrl,
          fetchFunction,
        }),
    });
    const discoveryState = await this.discover({
      provider: target.provider,
      resourceMetadataUrl,
      fetchFunction,
    });
    const existingClient =
      await this.discoveredOAuthClientService.findStoredClient({
        connectionProviderId: target.provider.id,
        workspaceId: target.workspaceId,
      });
    const storedClient =
      isDefined(existingClient) &&
      this.canReuseStoredClient({
        storedClient: existingClient,
        discoveryState,
      })
        ? await this.refreshDiscoveryState({
            target,
            storedClient: existingClient,
            discoveryState,
          })
        : await this.registerAndStoreClient({
            target,
            existingClient,
            discoveryState,
            fetchFunction,
          });

    return this.toResolvedClient({ storedClient, scope });
  }

  async resolveForTokenRequest(
    args: OAuthClientDriverArgs,
  ): Promise<ResolvedOAuthClient> {
    const target = this.toDiscoveryTarget(args);
    const storedClient =
      await this.discoveredOAuthClientService.findStoredClientOrThrow({
        connectionProviderId: target.provider.id,
        workspaceId: target.workspaceId,
      });

    return this.toResolvedClient({ storedClient, scope: undefined });
  }

  async forgetRejectedClient({
    clientId,
    ...args
  }: OAuthClientDriverArgs & { clientId: string }): Promise<void> {
    const target = this.toDiscoveryTarget(args);

    await this.discoveredOAuthClientService.deleteClient({
      connectionProviderId: target.provider.id,
      workspaceId: target.workspaceId,
      clientId,
    });
  }

  private toDiscoveryTarget({
    provider,
    workspaceId,
  }: OAuthClientDriverArgs): DiscoveryTarget {
    assertOAuthDiscoveryProvider(provider);

    return { provider, workspaceId };
  }

  private canReuseStoredClient({
    storedClient,
    discoveryState,
  }: {
    storedClient: OAuthDiscoveryStoredClient;
    discoveryState: OAuthDiscoveryState;
  }): boolean {
    return (
      storedClient.discoveryState.authorizationServerUrl ===
        discoveryState.authorizationServerUrl &&
      isStoredOAuthClientUsable({
        storedClient,
        redirectUrl: this.getRedirectUrl(),
        clientMetadataUrl: this.getClientMetadataUrl(),
        now: new Date(),
      })
    );
  }

  private async refreshDiscoveryState({
    target,
    storedClient,
    discoveryState,
  }: {
    target: DiscoveryTarget;
    storedClient: OAuthDiscoveryStoredClient;
    discoveryState: OAuthDiscoveryState;
  }): Promise<OAuthDiscoveryStoredClient> {
    if (isEqual(storedClient.discoveryState, discoveryState)) {
      return storedClient;
    }

    const client = { ...storedClient, discoveryState };

    await this.discoveredOAuthClientService.replaceClientIfUnchanged({
      client: this.toClientToSave({ target, client }),
      expectedClientId: storedClient.clientInformation.client_id,
    });

    return client;
  }

  private async registerAndStoreClient({
    target,
    existingClient,
    discoveryState,
    fetchFunction,
  }: {
    target: DiscoveryTarget;
    existingClient: OAuthDiscoveryStoredClient | null;
    discoveryState: OAuthDiscoveryState;
    fetchFunction: FetchLike;
  }): Promise<OAuthDiscoveryStoredClient> {
    const clientInformation = await this.identifyClient({
      provider: target.provider,
      discoveryState,
      fetchFunction,
    });
    const client: OAuthDiscoveryStoredClient = {
      redirectUri: this.getRedirectUrl(),
      registrationMethod:
        clientInformation.client_id === this.getClientMetadataUrl()
          ? 'CLIENT_ID_METADATA_DOCUMENT'
          : 'DYNAMIC_CLIENT_REGISTRATION',
      clientInformation,
      discoveryState,
    };
    const clientToSave = this.toClientToSave({ target, client });
    const isClientSaved = isDefined(existingClient)
      ? await this.discoveredOAuthClientService.replaceClientIfUnchanged({
          client: clientToSave,
          expectedClientId: existingClient.clientInformation.client_id,
        })
      : await this.discoveredOAuthClientService.insertClientIfAbsent(
          clientToSave,
        );

    if (isClientSaved) {
      return client;
    }

    // Another member's sign-in stored a client meanwhile: one client must issue every token
    const concurrentClient =
      await this.discoveredOAuthClientService.findStoredClient({
        connectionProviderId: target.provider.id,
        workspaceId: target.workspaceId,
      });

    return concurrentClient ?? client;
  }

  private async discover({
    provider,
    resourceMetadataUrl,
    fetchFunction,
  }: {
    provider: DiscoveryTarget['provider'];
    resourceMetadataUrl: URL | undefined;
    fetchFunction: FetchLike;
  }): Promise<OAuthDiscoveryState> {
    const resourceMetadata = await this.discoverResourceMetadata({
      provider,
      resourceMetadataUrl,
      fetchFunction,
    });
    const authorizationServerUrl =
      resourceMetadata?.authorization_servers?.[0] ??
      provider.oauthDiscoveryConfig.resourceUrl;
    const authorizationServerMetadata = await requestProviderOrThrow({
      provider,
      request: () =>
        discoverAuthorizationServerMetadata(authorizationServerUrl, {
          fetchFn: fetchFunction,
        }),
    });

    // jsonb drops undefined keys, so the stored state must compare equal to a fresh one
    return {
      authorizationServerUrl,
      ...(isDefined(authorizationServerMetadata) && {
        authorizationServerMetadata,
      }),
      ...(isDefined(resourceMetadata) && { resourceMetadata }),
      ...(isDefined(resourceMetadataUrl) && {
        resourceMetadataUrl: resourceMetadataUrl.toString(),
      }),
    };
  }

  private async discoverResourceMetadata({
    provider,
    resourceMetadataUrl,
    fetchFunction,
  }: {
    provider: DiscoveryTarget['provider'];
    resourceMetadataUrl: URL | undefined;
    fetchFunction: FetchLike;
  }): Promise<OAuthProtectedResourceMetadata | undefined> {
    const { resourceUrl } = provider.oauthDiscoveryConfig;
    let resourceMetadata: OAuthProtectedResourceMetadata;

    try {
      resourceMetadata = await discoverOAuthProtectedResourceMetadata(
        resourceUrl,
        { resourceMetadataUrl },
        fetchFunction,
      );
    } catch {
      return undefined;
    }

    if (
      !checkResourceAllowed({
        requestedResource: resourceUrl,
        configuredResource: resourceMetadata.resource,
      })
    ) {
      throw buildOAuthDiscoveryFailedException({
        provider,
        reason: `protected resource metadata of ${resourceUrl} names another resource: ${resourceMetadata.resource}`,
      });
    }

    return resourceMetadata;
  }

  private async identifyClient({
    provider,
    discoveryState,
    fetchFunction,
  }: {
    provider: DiscoveryTarget['provider'];
    discoveryState: OAuthDiscoveryState;
    fetchFunction: FetchLike;
  }): Promise<OAuthClientInformationFull> {
    const { authorizationServerUrl, authorizationServerMetadata } =
      discoveryState;
    const clientMetadataUrl = this.getClientMetadataUrl();
    const clientMetadata = buildOAuthDiscoveryClientMetadata({
      serverUrl: this.twentyConfigService.get('SERVER_URL'),
      frontendUrl: this.domainServerConfigService.getFrontUrl().toString(),
    });

    if (
      authorizationServerMetadata?.client_id_metadata_document_supported &&
      isDefined(clientMetadataUrl)
    ) {
      return { client_id: clientMetadataUrl, ...clientMetadata };
    }

    return requestProviderOrThrow({
      provider,
      request: () =>
        registerClient(authorizationServerUrl, {
          metadata: authorizationServerMetadata,
          clientMetadata,
          fetchFn: fetchFunction,
        }),
    });
  }

  private toClientToSave({
    target,
    client,
  }: {
    target: DiscoveryTarget;
    client: OAuthDiscoveryStoredClient;
  }): OAuthDiscoveryClientToSave {
    return {
      ...client,
      connectionProviderId: target.provider.id,
      workspaceId: target.workspaceId,
    };
  }

  private toResolvedClient({
    storedClient,
    scope,
  }: {
    storedClient: OAuthDiscoveryStoredClient;
    scope: string | undefined;
  }): ResolvedOAuthClient {
    const {
      authorizationServerUrl,
      authorizationServerMetadata,
      resourceMetadata,
    } = storedClient.discoveryState;
    const probedScopes = scope?.split(/\s+/).filter(Boolean) ?? [];

    return {
      authorizationEndpoint:
        authorizationServerMetadata?.authorization_endpoint ??
        new URL('/authorize', authorizationServerUrl).toString(),
      tokenEndpoint:
        authorizationServerMetadata?.token_endpoint ??
        new URL('/token', authorizationServerUrl).toString(),
      clientId: storedClient.clientInformation.client_id,
      clientSecret: storedClient.clientInformation.client_secret ?? null,
      tokenEndpointAuthMethod: resolveTokenEndpointAuthMethod(
        storedClient.clientInformation,
      ),
      scopes: isNonEmptyArray(probedScopes)
        ? probedScopes
        : (resourceMetadata?.scopes_supported ?? []),
      resource:
        resourceMetadata?.resource ??
        resourceUrlFromServerUrl(authorizationServerUrl).toString(),
      authorizationParams: null,
      tokenRequestContentType: 'form-urlencoded',
      shouldUsePkce: true,
    };
  }

  private getRedirectUrl(): string {
    return buildAppOAuthCallbackUrl(this.twentyConfigService.get('SERVER_URL'));
  }

  private getClientMetadataUrl(): string | null {
    const clientMetadataUrl = buildOAuthDiscoveryClientMetadataUrl(
      this.twentyConfigService.get('SERVER_URL'),
    );

    return isHttpsUrl(clientMetadataUrl) ? clientMetadataUrl : null;
  }

  private buildFetch(workspaceId: string): FetchLike {
    return this.secureHttpClientService.createFetchLike({
      context: { workspaceId, source: 'connection-provider' },
      timeoutMs: OAUTH_DISCOVERY_REQUEST_TIMEOUT_MS,
    });
  }
}
