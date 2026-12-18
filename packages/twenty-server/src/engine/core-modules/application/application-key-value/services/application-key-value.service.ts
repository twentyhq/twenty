import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { msg } from '@lingui/core/macro';
import { In, IsNull, Repository } from 'typeorm';

import { type AppKeyValue } from 'twenty-shared/application';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { APP_KEY_VALUE_PAIR_TYPES } from 'src/engine/core-modules/application/application-key-value/constants/app-key-value-pair-types.constant';
import { AppKeyValueScope } from 'src/engine/core-modules/application/application-key-value/enums/app-key-value-scope.enum';
import { ApplicationRegistrationEntity } from 'src/engine/core-modules/application/application-registration/application-registration.entity';
import { ApplicationEntity } from 'src/engine/core-modules/application/application.entity';
import {
  ApplicationException,
  ApplicationExceptionCode,
} from 'src/engine/core-modules/application/application.exception';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';
import {
  KeyValuePairEntity,
  KeyValuePairType,
} from 'src/engine/core-modules/key-value-pair/key-value-pair.entity';

@Injectable()
export class ApplicationKeyValueService {
  constructor(
    @InjectRepository(KeyValuePairEntity)
    private readonly keyValuePairRepository: Repository<KeyValuePairEntity>,
    @InjectWorkspaceScopedRepository(ApplicationEntity)
    private readonly applicationRepository: WorkspaceScopedRepository<ApplicationEntity>,
    @InjectRepository(ApplicationRegistrationEntity)
    private readonly applicationRegistrationRepository: Repository<ApplicationRegistrationEntity>,
  ) {}

  async get({
    application,
    workspaceId,
    key,
    scope,
  }: {
    application: FlatApplication;
    workspaceId: string;
    key: string;
    scope: AppKeyValueScope;
  }): Promise<AppKeyValue | null> {
    const scopedWhere =
      scope === AppKeyValueScope.SERVER
        ? {
            applicationId: await this.resolveServerApplicationId(application),
            workspaceId: IsNull(),
            type: KeyValuePairType.APPLICATION_VARIABLE,
          }
        : {
            applicationId: application.id,
            workspaceId,
            type: In(APP_KEY_VALUE_PAIR_TYPES),
          };

    const entry = await this.keyValuePairRepository.findOne({
      where: {
        key,
        ...scopedWhere,
      },
    });

    if (!isDefined(entry)) {
      return null;
    }

    return { key, value: entry.value, scope };
  }

  async set({
    application,
    workspaceId,
    key,
    value,
    scope,
    type,
  }: {
    application: FlatApplication;
    workspaceId: string;
    key: string;
    value: unknown;
    scope: AppKeyValueScope;
    type:
      | KeyValuePairType.APPLICATION_VARIABLE
      | KeyValuePairType.APPLICATION_PROTECTED_VARIABLE;
  }): Promise<AppKeyValue> {
    if (scope === AppKeyValueScope.SERVER) {
      return this.claimServerKey({ application, workspaceId, key });
    }

    const { raw: writtenRows } = await this.keyValuePairRepository
      .createQueryBuilder()
      .insert()
      .into(KeyValuePairEntity)
      .values({
        key,
        value: value as KeyValuePairEntity['value'],
        applicationId: application.id,
        workspaceId,
        userId: null,
        type,
      })
      .orUpdate(['value', 'type'], ['key', 'applicationId'], {
        indexPredicate:
          '"applicationId" IS NOT NULL AND "workspaceId" IS NOT NULL',
        overwriteCondition: {
          where:
            '"keyValuePair"."type" IN (:overwritableType, EXCLUDED."type")',
          parameters: {
            overwritableType: KeyValuePairType.APPLICATION_VARIABLE,
          },
        },
      })
      .execute();

    if (!isNonEmptyArray(writtenRows)) {
      throw new ApplicationException(
        `Key "${key}" is writable by logic functions only: set isWritableByLogicFunctionsOnly to write it`,
        ApplicationExceptionCode.FORBIDDEN,
        {
          userFriendlyMessage: msg`This key is writable by logic functions only. Set isWritableByLogicFunctionsOnly to write it.`,
        },
      );
    }

    return { key, value, scope };
  }

  async delete({
    application,
    workspaceId,
    key,
    scope,
    canDeleteProtectedEntry,
  }: {
    application: FlatApplication;
    workspaceId: string;
    key: string;
    scope: AppKeyValueScope;
    canDeleteProtectedEntry: boolean;
  }): Promise<boolean> {
    if (scope === AppKeyValueScope.SERVER) {
      const result = await this.keyValuePairRepository
        .createQueryBuilder()
        .delete()
        .where('"key" = :key', { key })
        .andWhere('"applicationId" = :applicationId', {
          applicationId: await this.resolveServerApplicationId(application),
        })
        .andWhere('"workspaceId" IS NULL')
        .andWhere('"type" = :type', {
          type: KeyValuePairType.APPLICATION_VARIABLE,
        })
        .andWhere('"value" = :value::jsonb', {
          value: JSON.stringify(workspaceId),
        })
        .execute();

      return (result.affected ?? 0) > 0;
    }

    const result = await this.keyValuePairRepository.delete({
      key,
      applicationId: application.id,
      workspaceId,
      type: canDeleteProtectedEntry
        ? In(APP_KEY_VALUE_PAIR_TYPES)
        : KeyValuePairType.APPLICATION_VARIABLE,
    });

    if ((result.affected ?? 0) > 0) {
      return true;
    }

    if (canDeleteProtectedEntry) {
      return false;
    }

    const isProtectedEntry = await this.keyValuePairRepository.existsBy({
      key,
      applicationId: application.id,
      workspaceId,
      type: KeyValuePairType.APPLICATION_PROTECTED_VARIABLE,
    });

    if (isProtectedEntry) {
      throw new ApplicationException(
        `Key "${key}" is writable by logic functions only and cannot be deleted by this caller`,
        ApplicationExceptionCode.FORBIDDEN,
        {
          userFriendlyMessage: msg`This key is writable by logic functions only and cannot be deleted by this caller.`,
        },
      );
    }

    return false;
  }

  // SERVER keys are a claim registry: the stored value is always the caller's
  // token-derived workspaceId, so any value passed by the caller is ignored.
  private async claimServerKey({
    application,
    workspaceId,
    key,
  }: {
    application: FlatApplication;
    workspaceId: string;
    key: string;
  }): Promise<AppKeyValue> {
    const serverApplicationId =
      await this.resolveServerApplicationId(application);
    const claimValue: unknown = workspaceId;

    await this.keyValuePairRepository
      .createQueryBuilder()
      .insert()
      .into(KeyValuePairEntity)
      .values({
        key,
        value: claimValue as KeyValuePairEntity['value'],
        applicationId: serverApplicationId,
        workspaceId: null,
        userId: null,
        type: KeyValuePairType.APPLICATION_VARIABLE,
      })
      .orIgnore()
      .execute();

    const entry = await this.keyValuePairRepository.findOne({
      where: {
        key,
        applicationId: serverApplicationId,
        workspaceId: IsNull(),
        type: KeyValuePairType.APPLICATION_VARIABLE,
      },
    });

    if (!isDefined(entry)) {
      throw new ApplicationException(
        `Could not persist server key "${key}"`,
        ApplicationExceptionCode.KEY_VALUE_PERSISTENCE_FAILED,
      );
    }

    const claimedWorkspaceId: unknown = entry.value;

    if (claimedWorkspaceId !== workspaceId) {
      throw new ApplicationException(
        `Server key "${key}" is already claimed by another workspace`,
        ApplicationExceptionCode.FORBIDDEN,
        {
          userFriendlyMessage: msg`This server key is already claimed by another workspace.`,
        },
      );
    }

    return { key, value: entry.value, scope: AppKeyValueScope.SERVER };
  }

  // SERVER entries of a registered application all live under the registration owner workspace's install
  private async resolveServerApplicationId(
    application: FlatApplication,
  ): Promise<string> {
    if (!isDefined(application.applicationRegistrationId)) {
      return application.id;
    }

    const registration = await this.applicationRegistrationRepository.findOne({
      where: { id: application.applicationRegistrationId },
    });

    if (!isDefined(registration) || !isDefined(registration.ownerWorkspaceId)) {
      return application.id;
    }

    if (registration.ownerWorkspaceId === application.workspaceId) {
      return application.id;
    }

    const ownerInstall = await this.applicationRepository.findOne(
      registration.ownerWorkspaceId,
      {
        where: {
          applicationRegistrationId: registration.id,
        },
      },
    );

    if (!isDefined(ownerInstall)) {
      throw new ApplicationException(
        `Server keys are unavailable for application ${application.id}: the registration owner workspace has no install`,
        ApplicationExceptionCode.APP_NOT_INSTALLED,
        {
          userFriendlyMessage: msg`Server keys require the application publisher workspace to have the application installed.`,
        },
      );
    }

    return ownerInstall.id;
  }
}
