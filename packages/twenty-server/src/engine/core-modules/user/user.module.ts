import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { CoreEntityCacheModule } from 'src/engine/core-entity-cache/core-entity-cache.module';
import { WorkspaceDomainsModule } from 'src/engine/core-modules/domain/workspace-domains/workspace-domains.module';
import { EmailVerificationModule } from 'src/engine/core-modules/email-verification/email-verification.module';
import { EventLogEmitterModule } from 'src/engine/core-modules/event-logs/emit/event-log-emitter.module';
import { FileModule } from 'src/engine/core-modules/file/file.module';
import { OnboardingModule } from 'src/engine/core-modules/onboarding/onboarding.module';
import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { UserWorkspaceModule } from 'src/engine/core-modules/user-workspace/user-workspace.module';
import { UserWorkspaceSuccessorTransferModule } from 'src/engine/core-modules/user-workspace/user-workspace-successor-transfer.module';
import { UserWorkspaceSuspensionModule } from 'src/engine/core-modules/user-workspace/user-workspace-suspension.module';
import { GlobalWorkspaceMemberListener } from 'src/engine/core-modules/user/services/global-workspace-member.listener';
import { UserEntityCacheProviderService } from 'src/engine/core-modules/user/services/user-entity-cache-provider.service';
import { WorkspaceFlatWorkspaceMemberMapCacheService } from 'src/engine/core-modules/user/services/workspace-flat-workspace-member-map-cache.service';
import { WorkspaceMemberTranspiler } from 'src/engine/core-modules/user/services/workspace-member-transpiler.service';
import { UserVarsModule } from 'src/engine/core-modules/user/user-vars/user-vars.module';
import { UserEntity } from 'src/engine/core-modules/user/user.entity';
import { UserResolver } from 'src/engine/core-modules/user/user.resolver';
import { WorkspaceModule } from 'src/engine/core-modules/workspace/workspace.module';
import { AgentHistoryModule } from 'src/engine/metadata-modules/ai/ai-history/ai-history.module';
import { PermissionsModule } from 'src/engine/permissions/permissions.module';
import { RoleAssignmentModule } from 'src/engine/permissions/role-assignment/role-assignment.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { TwoFactorAuthenticationModule } from 'src/engine/core-modules/two-factor-authentication/two-factor-authentication.module';

import { UserService } from './services/user.service';

@Module({
  imports: [
    forwardRef(() => TwoFactorAuthenticationModule),
    TypeOrmModule.forFeature([UserEntity]),
    FileModule,
    WorkspaceModule,
    OnboardingModule,
    TypeOrmModule.forFeature([UserWorkspaceEntity]),
    UserVarsModule,
    UserWorkspaceModule,
    UserWorkspaceSuccessorTransferModule,
    UserWorkspaceSuspensionModule,
    RoleAssignmentModule,
    AgentHistoryModule,
    PermissionsModule,
    EmailVerificationModule,
    EventLogEmitterModule,
    WorkspaceDomainsModule,
    WorkspaceCacheModule,
    CoreEntityCacheModule,
  ],
  exports: [UserService, WorkspaceMemberTranspiler],
  providers: [
    UserService,
    UserResolver,
    UserEntityCacheProviderService,
    WorkspaceMemberTranspiler,
    WorkspaceFlatWorkspaceMemberMapCacheService,
    GlobalWorkspaceMemberListener,
  ],
})
export class UserModule {}
