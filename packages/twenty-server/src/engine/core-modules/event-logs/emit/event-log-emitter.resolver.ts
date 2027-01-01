import { UseFilters, UseGuards, UsePipes } from '@nestjs/common';
import { Args, Mutation } from '@nestjs/graphql';

import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { EventLogEmitterExceptionFilter } from 'src/engine/core-modules/event-logs/emit/event-log-emitter-exception.filter';
import {
  EventLogEmitterException,
  EventLogEmitterExceptionCode,
} from 'src/engine/core-modules/event-logs/emit/event-log-emitter.exception';
import { CreateObjectEventInput } from 'src/engine/core-modules/event-logs/emit/dtos/create-object-event.input';
import { findTrackEventNameByLogName } from 'src/engine/core-modules/event-logs/emit/utils/find-track-event-name-by-log-name.util';
import { PreventNestToAutoLogGraphqlErrorsFilter } from 'src/engine/core-modules/graphql/filters/prevent-nest-to-auto-log-graphql-errors.filter';
import { ResolverValidationPipe } from 'src/engine/core-modules/graphql/pipes/resolver-validation.pipe';
import { UserEntity } from 'src/engine/core-modules/user/user.entity';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { AuthUser } from 'src/engine/decorators/auth/auth-user.decorator';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { AllowSuspendedWorkspace } from 'src/engine/decorators/auth/allow-suspended-workspace.decorator';
import { NoPermissionGuard } from 'src/engine/guards/no-permission.guard';
import { PublicEndpointGuard } from 'src/engine/guards/public-endpoint.guard';
import { AuthGraphqlApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-graphql-api-exception.filter';

import { Analytics } from './dtos/analytics.dto';
import { CreateAnalyticsInputV2 } from './dtos/create-analytics.input';
import { EventLogEmitterService } from './event-log-emitter.service';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';

@MetadataResolver(() => Analytics)
@UsePipes(ResolverValidationPipe)
@UseFilters(
  EventLogEmitterExceptionFilter,
  PreventNestToAutoLogGraphqlErrorsFilter,
  AuthGraphqlApiExceptionFilter,
)
export class EventLogEmitterResolver {
  constructor(
    private readonly eventLogEmitterService: EventLogEmitterService,
  ) {}

  @Mutation(() => Analytics)
  @UseGuards(
    AccessPolicyGuard({
      authPrincipals: {
        userSession: {
          standard: true,
          impersonated: true,
          playground: true,
          workspaceAgnostic: false,
        },
        apiKey: true,
        oauthClient: true,
        application: true,
      },
      requiredPermissionFlags: [],
    }),
  )
  async createObjectEvent(
    @Args()
    createObjectEventInput: CreateObjectEventInput,
    @AuthWorkspace() workspace: WorkspaceEntity | undefined,
    @AuthUser({ allowUndefined: true }) user: UserEntity | undefined,
  ) {
    if (!workspace) {
      throw new EventLogEmitterException(
        'Missing workspace',
        EventLogEmitterExceptionCode.INVALID_INPUT,
      );
    }

    const event = findTrackEventNameByLogName(createObjectEventInput.event);

    if (!isDefined(event)) {
      throw new EventLogEmitterException(
        `Unknown event ${createObjectEventInput.event}`,
        EventLogEmitterExceptionCode.INVALID_INPUT,
      );
    }

    const eventLogContext = this.eventLogEmitterService.createContext({
      workspaceId: workspace.id,
      userId: user?.id,
    });

    return eventLogContext.createObjectEvent(event, {
      ...createObjectEventInput.properties,
      recordId: createObjectEventInput.recordId,
      objectMetadataId: createObjectEventInput.objectMetadataId,
      isCustom: true,
    });
  }

  @Mutation(() => Analytics)
  @UseGuards(PublicEndpointGuard, NoPermissionGuard)
  @AllowSuspendedWorkspace()
  async trackAnalytics(
    @Args() { type, name, properties }: CreateAnalyticsInputV2,
    @AuthWorkspace({ allowUndefined: true })
    workspace: WorkspaceEntity | undefined,
    @AuthUser({ allowUndefined: true }) user: UserEntity | undefined,
  ) {
    if (type !== 'pageview' || !isNonEmptyString(name)) {
      throw new EventLogEmitterException(
        'Only page views can be tracked',
        EventLogEmitterExceptionCode.INVALID_TYPE,
      );
    }

    const eventLogContext = this.eventLogEmitterService.createContext({
      workspaceId: workspace?.id,
      userId: user?.id,
    });

    return eventLogContext.createPageviewEvent(name, properties ?? {});
  }
}
