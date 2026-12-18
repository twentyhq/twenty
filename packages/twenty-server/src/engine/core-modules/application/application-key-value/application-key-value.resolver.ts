import { UseFilters, UseGuards } from '@nestjs/common';
import { Args, Mutation, Query } from '@nestjs/graphql';

import { type AppKeyValue } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { ApplicationExceptionFilter } from 'src/engine/core-modules/application/application-exception-filter';
import { AppKeyValueDto } from 'src/engine/core-modules/application/application-key-value/dtos/app-key-value.dto';
import { SetAppKeyValueInput } from 'src/engine/core-modules/application/application-key-value/dtos/set-app-key-value.input';
import { AppKeyValueScope } from 'src/engine/core-modules/application/application-key-value/enums/app-key-value-scope.enum';
import { ApplicationKeyValueService } from 'src/engine/core-modules/application/application-key-value/services/application-key-value.service';
import { validateAppKeyValueProtectionOrThrow } from 'src/engine/core-modules/application/application-key-value/utils/validate-app-key-value-protection-or-throw.util';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type AuthContextUser } from 'src/engine/core-modules/auth/types/auth-context.type';
import { KeyValuePairType } from 'src/engine/core-modules/key-value-pair/key-value-pair.entity';
import { type FlatWorkspace } from 'src/engine/core-modules/workspace/types/flat-workspace.type';
import { AuthApplication } from 'src/engine/decorators/auth/auth-application.decorator';
import { AuthUser } from 'src/engine/decorators/auth/auth-user.decorator';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { AuthGraphqlApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-graphql-api-exception.filter';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';

@UseGuards(
  AccessPolicyGuard({
    authPrincipals: {
      userSession: false,
      apiKey: false,
      oauthClient: false,
      application: true,
    },
    requiredPermissionFlags: [],
  }),
)
@UseFilters(ApplicationExceptionFilter, AuthGraphqlApiExceptionFilter)
@MetadataResolver()
export class ApplicationKeyValueResolver {
  constructor(
    private readonly applicationKeyValueService: ApplicationKeyValueService,
  ) {}

  @Query(() => AppKeyValueDto, { nullable: true })
  async appKeyValue(
    @AuthApplication() application: FlatApplication,
    @AuthWorkspace() workspace: FlatWorkspace,
    @Args('key') key: string,
    @Args('scope', {
      type: () => AppKeyValueScope,
      nullable: true,
      defaultValue: AppKeyValueScope.WORKSPACE,
    })
    scope: AppKeyValueScope,
  ): Promise<AppKeyValue | null> {
    return this.applicationKeyValueService.get({
      application,
      workspaceId: workspace.id,
      key,
      scope,
    });
  }

  @Mutation(() => AppKeyValueDto)
  async setAppKeyValue(
    @AuthApplication() application: FlatApplication,
    @AuthWorkspace() workspace: FlatWorkspace,
    @AuthUser({ allowUndefined: true }) user: AuthContextUser | undefined,
    @Args('input') input: SetAppKeyValueInput,
  ): Promise<AppKeyValue> {
    const scope = input.scope ?? AppKeyValueScope.WORKSPACE;
    const isWritableByLogicFunctionsOnly =
      input.isWritableByLogicFunctionsOnly ?? false;

    validateAppKeyValueProtectionOrThrow({
      isWritableByLogicFunctionsOnly,
      scope,
      isCallerBoundToUser: isDefined(user),
    });

    return this.applicationKeyValueService.set({
      application,
      workspaceId: workspace.id,
      key: input.key,
      value: input.value,
      scope,
      type: isWritableByLogicFunctionsOnly
        ? KeyValuePairType.APPLICATION_PROTECTED_VARIABLE
        : KeyValuePairType.APPLICATION_VARIABLE,
    });
  }

  @Mutation(() => Boolean)
  async deleteAppKeyValue(
    @AuthApplication() application: FlatApplication,
    @AuthWorkspace() workspace: FlatWorkspace,
    @AuthUser({ allowUndefined: true }) user: AuthContextUser | undefined,
    @Args('key') key: string,
    @Args('scope', {
      type: () => AppKeyValueScope,
      nullable: true,
      defaultValue: AppKeyValueScope.WORKSPACE,
    })
    scope: AppKeyValueScope,
    @Args('isWritableByLogicFunctionsOnly', {
      type: () => Boolean,
      nullable: true,
      defaultValue: false,
    })
    isWritableByLogicFunctionsOnly: boolean,
  ): Promise<boolean> {
    validateAppKeyValueProtectionOrThrow({
      isWritableByLogicFunctionsOnly,
      scope,
      isCallerBoundToUser: isDefined(user),
    });

    return this.applicationKeyValueService.delete({
      application,
      workspaceId: workspace.id,
      key,
      scope,
      type: isWritableByLogicFunctionsOnly
        ? KeyValuePairType.APPLICATION_PROTECTED_VARIABLE
        : KeyValuePairType.APPLICATION_VARIABLE,
    });
  }
}
