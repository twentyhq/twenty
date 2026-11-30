import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { type ConnectionProviderScope } from 'twenty-shared/application';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { In, IsNull, Not, Repository } from 'typeorm';

import { ApplicationRegistrationVariableEntity } from 'src/engine/core-modules/application/application-registration-variable/application-registration-variable.entity';
import { ApplicationEntity } from 'src/engine/core-modules/application/application.entity';
import { ConnectionProviderExceptionCode } from 'src/engine/core-modules/application/connection-provider/connection-provider-exception-code.enum';
import { ConnectionProviderEntity } from 'src/engine/core-modules/application/connection-provider/connection-provider.entity';
import { ConnectionProviderException } from 'src/engine/core-modules/application/connection-provider/connection-provider.exception';
import { type ApplicationConnectionProviderDTO } from 'src/engine/core-modules/application/connection-provider/dtos/application-connection-provider.dto';
import { assertOAuthProvider } from 'src/engine/core-modules/application/connection-provider/utils/assert-oauth-provider.util';
import { SecretEncryptionService } from 'src/engine/core-modules/secret-encryption/secret-encryption.service';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';

@Injectable()
export class ConnectionProviderService {
  constructor(
    @InjectWorkspaceScopedRepository(ConnectionProviderEntity)
    private readonly connectionProviderRepository: WorkspaceScopedRepository<ConnectionProviderEntity>,
    @InjectWorkspaceScopedRepository(ApplicationEntity)
    private readonly applicationRepository: WorkspaceScopedRepository<ApplicationEntity>,
    @InjectRepository(ApplicationRegistrationVariableEntity)
    private readonly registrationVariableRepository: Repository<ApplicationRegistrationVariableEntity>,
    private readonly secretEncryptionService: SecretEncryptionService,
  ) {}

  async getClientCredentials(
    provider: ConnectionProviderEntity,
  ): Promise<{ clientId: string; clientSecret: string }> {
    assertOAuthProvider(provider);

    const application = await this.applicationRepository.findOneBy(
      provider.workspaceId,
      { id: provider.applicationId },
    );

    if (!isDefined(application?.applicationRegistrationId)) {
      throw new ConnectionProviderException(
        `Application ${provider.applicationId} has no registration; OAuth client credentials cannot be resolved`,
        ConnectionProviderExceptionCode.CLIENT_CREDENTIALS_NOT_CONFIGURED,
      );
    }

    const { clientIdVariable, clientSecretVariable } = provider.oauthConfig;

    const variables = await this.registrationVariableRepository.find({
      where: {
        applicationRegistrationId: application.applicationRegistrationId,
        key: In([clientIdVariable, clientSecretVariable]),
      },
    });

    const valuesByKey = new Map(
      variables.map((v) => [
        v.key,
        this.secretEncryptionService.decryptVersionedOrThrow(v.encryptedValue),
      ]),
    );

    const clientId = valuesByKey.get(clientIdVariable) ?? '';
    const clientSecret = valuesByKey.get(clientSecretVariable) ?? '';

    if (!clientId || !clientSecret) {
      throw new ConnectionProviderException(
        `OAuth client credentials are not configured for provider "${provider.name}". The server administrator needs to fill in "${clientIdVariable}" and "${clientSecretVariable}" on the application registration.`,
        ConnectionProviderExceptionCode.CLIENT_CREDENTIALS_NOT_CONFIGURED,
      );
    }

    return { clientId, clientSecret };
  }

  async areClientCredentialsConfigured(
    provider: ConnectionProviderEntity,
  ): Promise<boolean> {
    const result = await this.areClientCredentialsConfiguredBatch({
      providers: [provider],
      workspaceId: provider.workspaceId,
    });

    return result.get(provider.id) ?? false;
  }

  async areClientCredentialsConfiguredBatch({
    providers,
    workspaceId,
  }: {
    providers: ConnectionProviderEntity[];
    workspaceId: string;
  }): Promise<Map<string, boolean>> {
    const result = new Map<string, boolean>();

    if (providers.length === 0) {
      return result;
    }

    const oauthProviders = providers.filter(
      (p) => p.type === 'oauth' && isDefined(p.oauthConfig),
    );

    for (const provider of providers) {
      result.set(provider.id, false);
    }

    if (oauthProviders.length === 0) {
      return result;
    }

    const applicationIds = [
      ...new Set(oauthProviders.map((p) => p.applicationId)),
    ];
    const applications = await this.applicationRepository.find(workspaceId, {
      where: { id: In(applicationIds) },
    });
    const registrationIdByApplicationId = new Map(
      applications.map((app) => [app.id, app.applicationRegistrationId]),
    );

    const registrationIds = [
      ...new Set(
        applications
          .map((app) => app.applicationRegistrationId)
          .filter(isDefined),
      ),
    ];

    if (registrationIds.length === 0) {
      return result;
    }

    const allKeys = oauthProviders.flatMap((p) => [
      p.oauthConfig!.clientIdVariable,
      p.oauthConfig!.clientSecretVariable,
    ]);
    const variables = await this.registrationVariableRepository.find({
      where: {
        applicationRegistrationId: In(registrationIds),
        key: In(allKeys),
      },
    });

    const filledKeysByRegistrationId = new Map<string, Set<string>>();

    for (const variable of variables) {
      if (
        this.secretEncryptionService.decryptVersionedOrThrow(
          variable.encryptedValue,
        ) === ''
      ) {
        continue;
      }
      const set =
        filledKeysByRegistrationId.get(variable.applicationRegistrationId) ??
        new Set<string>();

      set.add(variable.key);
      filledKeysByRegistrationId.set(variable.applicationRegistrationId, set);
    }

    for (const provider of oauthProviders) {
      const registrationId = registrationIdByApplicationId.get(
        provider.applicationId,
      );

      if (!isDefined(registrationId)) {
        continue;
      }

      const filled = filledKeysByRegistrationId.get(registrationId);
      const { clientIdVariable, clientSecretVariable } = provider.oauthConfig!;

      result.set(
        provider.id,
        filled?.has(clientIdVariable) === true &&
          filled?.has(clientSecretVariable) === true,
      );
    }

    return result;
  }

  async findOneByApplicationAndName({
    applicationId,
    name,
    workspaceId,
  }: {
    applicationId: string;
    name: string;
    workspaceId: string;
  }): Promise<ConnectionProviderEntity | null> {
    return this.connectionProviderRepository.findOne(workspaceId, {
      where: { applicationId, name },
    });
  }

  async findManyWithConnectionCheckByApplication({
    applicationId,
    workspaceId,
  }: {
    applicationId: string;
    workspaceId: string;
  }): Promise<ConnectionProviderEntity[]> {
    return this.connectionProviderRepository.find(workspaceId, {
      where: {
        applicationId,
        checkConnectionLogicFunctionUniversalIdentifier: Not(IsNull()),
      },
    });
  }

  async findOneByIdOrThrow({
    id,
    workspaceId,
  }: {
    id: string;
    workspaceId: string;
  }): Promise<ConnectionProviderEntity> {
    const provider = await this.connectionProviderRepository.findOne(
      workspaceId,
      { where: { id } },
    );

    if (!isDefined(provider)) {
      throw new ConnectionProviderException(
        `Connection provider with id "${id}" not found`,
        ConnectionProviderExceptionCode.PROVIDER_NOT_FOUND,
      );
    }

    return provider;
  }

  async findManyDtosByApplications({
    applicationIds,
    workspaceId,
    scope,
  }: {
    applicationIds: string[];
    workspaceId: string;
    scope?: ConnectionProviderScope;
  }): Promise<ApplicationConnectionProviderDTO[]> {
    if (!isNonEmptyArray(applicationIds)) {
      return [];
    }

    const providers = await this.connectionProviderRepository.find(
      workspaceId,
      {
        where: {
          applicationId: In(applicationIds),
          ...(isDefined(scope) ? { scope } : {}),
        },
      },
    );

    const credentialsConfiguredByProviderId =
      await this.areClientCredentialsConfiguredBatch({
        providers,
        workspaceId,
      });

    return providers.map((provider) => ({
      id: provider.id,
      applicationId: provider.applicationId,
      type: provider.type,
      name: provider.name,
      displayName: provider.displayName,
      scope: provider.scope,
      allowMultipleConnections: provider.allowMultipleConnections,
      logo: provider.logo,
      hasConnectionCheck: isDefined(
        provider.checkConnectionLogicFunctionUniversalIdentifier,
      ),
      oauth:
        provider.type === 'oauth' && isDefined(provider.oauthConfig)
          ? {
              scopes: provider.oauthConfig.scopes,
              isClientCredentialsConfigured:
                credentialsConfiguredByProviderId.get(provider.id) ?? false,
            }
          : null,
    }));
  }
}
