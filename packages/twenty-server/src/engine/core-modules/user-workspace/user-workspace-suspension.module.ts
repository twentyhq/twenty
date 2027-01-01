import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { CoreEntityCacheModule } from 'src/engine/core-entity-cache/core-entity-cache.module';
import { CacheLockModule } from 'src/engine/core-modules/cache-lock/cache-lock.module';
import { UserSessionModule } from 'src/engine/core-modules/user-session/user-session.module';
import { UserWorkspaceSuspensionService } from 'src/engine/core-modules/user-workspace/services/user-workspace-suspension.service';
import { UserWorkspaceSuspensionResolver } from 'src/engine/core-modules/user-workspace/user-workspace-suspension.resolver';
import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { UserWorkspaceModule } from 'src/engine/core-modules/user-workspace/user-workspace.module';
import { ConnectedAccountMetadataModule } from 'src/engine/metadata-modules/connected-account/connected-account-metadata.module';
import { PermissionsModule } from 'src/engine/permissions/permissions.module';
import { RoleAssignmentModule } from 'src/engine/permissions/role-assignment/role-assignment.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([UserWorkspaceEntity]),
    CacheLockModule,
    ConnectedAccountMetadataModule,
    CoreEntityCacheModule,
    PermissionsModule,
    RoleAssignmentModule,
    UserSessionModule,
    UserWorkspaceModule,
    WorkspaceCacheModule,
  ],
  providers: [UserWorkspaceSuspensionService, UserWorkspaceSuspensionResolver],
  exports: [UserWorkspaceSuspensionService],
})
export class UserWorkspaceSuspensionModule {}
