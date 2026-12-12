/* @license Enterprise */

import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { msg } from '@lingui/core/macro';
import { custom, Issuer } from 'openid-client';
import { isDefined } from 'twenty-shared/utils';
import { QueryFailedError, Repository } from 'typeorm';

import { POSTGRESQL_ERROR_CODES } from 'src/engine/workspace-query-executor/constants/postgres-error-codes.constants';
import { type QueryFailedErrorWithCode } from 'src/engine/api/graphql/workspace-query-runner/utils/workspace-query-runner-graphql-api-exception-handler.util';
import {
  WorkspaceSsoIdentityProviderEntity,
  IdentityProviderType,
  OidcResponseType,
} from 'src/engine/core-modules/sso/workspace-sso-identity-provider.entity';
import { BillingEntitlementKey } from 'src/engine/core-modules/billing/enums/billing-entitlement-key.enum';
import { BillingService } from 'src/engine/core-modules/billing/services/billing.service';
import { InjectCacheStorage } from 'src/engine/core-modules/cache-storage/decorators/cache-storage.decorator';
import { CacheStorageService } from 'src/engine/core-modules/cache-storage/services/cache-storage.service';
import { CacheStorageNamespace } from 'src/engine/core-modules/cache-storage/types/cache-storage-namespace.enum';
import { ExceptionHandlerService } from 'src/engine/core-modules/exception-handler/exception-handler.service';
import { isEncryptedString } from 'src/engine/core-modules/secret-encryption/branded-strings/is-encrypted-string.util';
import { type PlaintextString } from 'src/engine/core-modules/secret-encryption/branded-strings/plaintext-string.type';
import { SecretEncryptionService } from 'src/engine/core-modules/secret-encryption/secret-encryption.service';
import { SecureHttpClientService } from 'src/engine/core-modules/secure-http-client/secure-http-client.service';
import { CONSUMED_SAML_ASSERTION_CACHE_KEY_PREFIX } from 'src/engine/core-modules/sso/constants/consumed-saml-assertion-cache-key-prefix.constant';
import {
  SsoException,
  SsoExceptionCode,
} from 'src/engine/core-modules/sso/sso.exception';
import {
  type OidcConfiguration,
  type SamlConfiguration,
  type SsoConfiguration,
} from 'src/engine/core-modules/sso/types/sso-configurations.type';
import { resolveIdTokenSigningAlgorithm } from 'src/engine/core-modules/sso/utils/resolve-id-token-signing-algorithm.util';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';

@Injectable()
export class SsoService {
  private readonly featureLookUpKey = BillingEntitlementKey.SSO;

  // openid-client resolves this hook on the Issuer class, issuer and client instances, so all three get it.
  // It deep-merges the result with its own per-request options, so only the agent is returned.
  private readonly oidcHttpOptions = (url: URL) => ({
    agent: this.secureHttpClientService.getSsrfSafeAgent(url),
  });

  constructor(
    @InjectRepository(WorkspaceSsoIdentityProviderEntity)
    private readonly workspaceSsoIdentityProviderRepository: Repository<WorkspaceSsoIdentityProviderEntity>,
    private readonly twentyConfigService: TwentyConfigService,
    private readonly billingService: BillingService,
    private readonly exceptionHandlerService: ExceptionHandlerService,
    private readonly secureHttpClientService: SecureHttpClientService,
    private readonly secretEncryptionService: SecretEncryptionService,
    @InjectCacheStorage(CacheStorageNamespace.EngineAuthSession)
    private readonly cacheStorage: CacheStorageService,
  ) {
    Issuer[custom.http_options] = this.oidcHttpOptions;
  }

  private async isSsoEnabled(workspaceId: string) {
    const isSsoBillingEnabled = await this.billingService.hasEntitlement(
      workspaceId,
      this.featureLookUpKey,
    );

    if (!isSsoBillingEnabled) {
      throw new SsoException(
        `No entitlement found for this workspace`,
        SsoExceptionCode.SSO_DISABLE,
      );
    }
  }

  async discoverOidcIssuer(issuerUrl: string) {
    try {
      return await Issuer.discover(issuerUrl);
    } catch (error) {
      // Surfaced so a blocked private-network issuer is diagnosable at setup; at login it only shows as a redirect.
      const reason = error instanceof Error ? error.message : String(error);

      throw new SsoException(
        `Invalid issuer: ${reason}`,
        SsoExceptionCode.INVALID_ISSUER_URL,
        { userFriendlyMessage: msg`Invalid issuer URL: ${reason}` },
      );
    }
  }

  async createOidcIdentityProvider(
    data: Pick<
      WorkspaceSsoIdentityProviderEntity,
      'issuer' | 'clientID' | 'name'
    > & { clientSecret: string },
    workspaceId: string,
  ) {
    try {
      await this.isSsoEnabled(workspaceId);

      const issuer = await this.discoverOidcIssuer(data.issuer);

      const identityProvider =
        await this.workspaceSsoIdentityProviderRepository.save({
          type: IdentityProviderType.OIDC,
          clientID: data.clientID,
          clientSecret: this.secretEncryptionService.encryptVersioned(
            data.clientSecret as PlaintextString,
            { workspaceId },
          ),
          issuer: issuer.metadata.issuer,
          name: data.name,
          workspaceId,
        });

      return {
        id: identityProvider.id,
        type: identityProvider.type,
        name: identityProvider.name,
        status: identityProvider.status,
        issuer: identityProvider.issuer,
      };
    } catch (err) {
      if (err instanceof SsoException) {
        throw err;
      }

      this.exceptionHandlerService.captureExceptions([err]);

      throw new SsoException(
        'Unknown SSO configuration error',
        SsoExceptionCode.UNKNOWN_SSO_CONFIGURATION_ERROR,
      );
    }
  }

  async createSamlIdentityProvider(
    data: Pick<
      WorkspaceSsoIdentityProviderEntity,
      'ssoURL' | 'certificate' | 'fingerprint' | 'id' | 'name' | 'issuer'
    >,
    workspaceId: string,
  ) {
    await this.isSsoEnabled(workspaceId);

    const identityProvider = {
      id: data.id,
      name: data.name,
      issuer: data.issuer,
      ssoURL: data.ssoURL,
      certificate: data.certificate,
      fingerprint: data.fingerprint,
      type: IdentityProviderType.SAML,
      workspaceId,
    };

    try {
      const { generatedMaps } =
        await this.workspaceSsoIdentityProviderRepository.insert(
          identityProvider,
        );

      const { status } = generatedMaps[0] as Pick<
        WorkspaceSsoIdentityProviderEntity,
        'status'
      >;

      return {
        id: identityProvider.id,
        type: identityProvider.type,
        name: identityProvider.name,
        issuer: this.buildIssuerURL(identityProvider),
        status,
      };
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        (error as QueryFailedErrorWithCode).code ===
          POSTGRESQL_ERROR_CODES.UNIQUE_VIOLATION
      ) {
        throw new SsoException(
          'Identity provider already exists',
          SsoExceptionCode.IDENTITY_PROVIDER_ALREADY_EXISTS,
        );
      }

      throw error;
    }
  }

  async findSsoIdentityProviderById(identityProviderId: string) {
    return (await this.workspaceSsoIdentityProviderRepository.findOne({
      where: { id: identityProviderId },
      relations: { workspace: true },
    })) as (SsoConfiguration & WorkspaceSsoIdentityProviderEntity) | null;
  }

  async consumeSamlAssertion({
    identityProviderId,
    assertionId,
    validUntil,
  }: {
    identityProviderId: string;
    assertionId: string;
    validUntil: Date;
  }): Promise<boolean> {
    return this.cacheStorage.setIfAbsent(
      `${CONSUMED_SAML_ASSERTION_CACHE_KEY_PREFIX}:${identityProviderId}:${assertionId}`,
      true,
      Math.max(validUntil.getTime() - Date.now(), 1),
    );
  }

  buildCallbackUrl(
    identityProvider: Pick<WorkspaceSsoIdentityProviderEntity, 'type' | 'id'>,
  ) {
    const callbackURL = new URL(this.twentyConfigService.get('SERVER_URL'));

    callbackURL.pathname = `/auth/${identityProvider.type.toLowerCase()}/callback`;

    if (identityProvider.type === IdentityProviderType.SAML) {
      callbackURL.pathname += `/${identityProvider.id}`;
    }

    return callbackURL.toString();
  }

  buildIssuerURL(
    identityProvider: Pick<WorkspaceSsoIdentityProviderEntity, 'id' | 'type'>,
    searchParams?: Record<string, string | boolean>,
  ) {
    const authorizationUrl = new URL(
      this.twentyConfigService.get('SERVER_URL'),
    );

    authorizationUrl.pathname = `/auth/${identityProvider.type.toLowerCase()}/login/${identityProvider.id}`;

    if (searchParams) {
      Object.entries(searchParams).forEach(([key, value]) => {
        authorizationUrl.searchParams.append(key, value.toString());
      });
    }

    return authorizationUrl.toString();
  }

  private isOidcIdentityProvider(
    identityProvider: WorkspaceSsoIdentityProviderEntity,
  ): identityProvider is OidcConfiguration &
    WorkspaceSsoIdentityProviderEntity {
    return identityProvider.type === IdentityProviderType.OIDC;
  }

  isSamlIdentityProvider(
    identityProvider: WorkspaceSsoIdentityProviderEntity,
  ): identityProvider is SamlConfiguration &
    WorkspaceSsoIdentityProviderEntity {
    return identityProvider.type === IdentityProviderType.SAML;
  }

  // TODO(@FelixMalfait): drop the plaintext branch once 2.72 leaves the upgrade window; rows from before its backfill still hold plaintext
  private decryptClientSecretOrThrow(
    identityProvider: Pick<OidcConfiguration, 'clientSecret'> &
      Pick<WorkspaceSsoIdentityProviderEntity, 'workspaceId'>,
  ): string {
    if (!isEncryptedString(identityProvider.clientSecret)) {
      return identityProvider.clientSecret;
    }

    return this.secretEncryptionService.decryptVersionedOrThrow(
      identityProvider.clientSecret,
      { workspaceId: identityProvider.workspaceId },
    );
  }

  getOidcClient(
    identityProvider: WorkspaceSsoIdentityProviderEntity,
    issuer: Issuer,
  ) {
    if (!this.isOidcIdentityProvider(identityProvider)) {
      throw new SsoException(
        'Invalid Identity Provider type',
        SsoExceptionCode.INVALID_IDP_TYPE,
      );
    }

    issuer[custom.http_options] = this.oidcHttpOptions;

    const idTokenSigningAlgorithm = resolveIdTokenSigningAlgorithm(
      issuer.metadata,
    );

    const client = new issuer.Client({
      client_id: identityProvider.clientID,
      client_secret: this.decryptClientSecretOrThrow(identityProvider),
      redirect_uris: [this.buildCallbackUrl(identityProvider)],
      response_types: [OidcResponseType.CODE],
      ...(isDefined(idTokenSigningAlgorithm) && {
        id_token_signed_response_alg: idTokenSigningAlgorithm,
      }),
    });

    client[custom.http_options] = this.oidcHttpOptions;

    return client;
  }

  async getAuthorizationUrlForSSO(
    identityProviderId: string,
    searchParams: Record<string, string | boolean>,
  ) {
    const identityProvider =
      (await this.workspaceSsoIdentityProviderRepository.findOne({
        where: {
          id: identityProviderId,
        },
      })) as WorkspaceSsoIdentityProviderEntity & SsoConfiguration;

    if (!identityProvider) {
      throw new SsoException(
        'Identity Provider not found',
        SsoExceptionCode.IDENTITY_PROVIDER_NOT_FOUND,
      );
    }

    return {
      id: identityProvider.id,
      authorizationURL: this.buildIssuerURL(identityProvider, searchParams),
      type: identityProvider.type,
    };
  }

  async getSsoIdentityProviders(workspaceId: string) {
    return (await this.workspaceSsoIdentityProviderRepository.find({
      where: { workspaceId },
      select: ['id', 'name', 'type', 'issuer', 'status'],
    })) as Array<
      Pick<
        WorkspaceSsoIdentityProviderEntity,
        'id' | 'name' | 'type' | 'issuer' | 'status'
      >
    >;
  }

  async deleteSsoIdentityProvider(
    identityProviderId: string,
    workspaceId: string,
  ) {
    const identityProvider =
      await this.workspaceSsoIdentityProviderRepository.findOne({
        where: {
          id: identityProviderId,
          workspaceId,
        },
      });

    if (!identityProvider) {
      throw new SsoException(
        'Identity Provider not found',
        SsoExceptionCode.IDENTITY_PROVIDER_NOT_FOUND,
      );
    }

    await this.workspaceSsoIdentityProviderRepository.delete({
      id: identityProvider.id,
    });

    return { identityProviderId: identityProvider.id };
  }

  async editSsoIdentityProvider(
    payload: Partial<WorkspaceSsoIdentityProviderEntity>,
    workspaceId: string,
  ) {
    const ssoIdp = await this.workspaceSsoIdentityProviderRepository.findOne({
      where: {
        id: payload.id,
        workspaceId,
      },
    });

    if (!ssoIdp) {
      throw new SsoException(
        'Identity Provider not found',
        SsoExceptionCode.IDENTITY_PROVIDER_NOT_FOUND,
      );
    }

    const result = await this.workspaceSsoIdentityProviderRepository.save({
      ...ssoIdp,
      ...payload,
    });

    return {
      id: result.id,
      type: result.type,
      issuer: result.issuer,
      name: result.name,
      status: result.status,
    };
  }
}
