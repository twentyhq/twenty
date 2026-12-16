import { SdkClientModule } from 'src/engine/core-modules/sdk-client/sdk-client.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FrontComponentEntity } from 'src/engine/metadata-modules/front-component/entities/front-component.entity';
import { provideWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/provide-workspace-scoped-repository';
import { Module } from '@nestjs/common';
import { FrontComponentModule } from 'src/engine/metadata-modules/front-component/front-component.module';
import { TypeORMModule } from 'src/database/typeorm/typeorm.module';

import { WorkspaceDomainsModule } from 'src/engine/core-modules/domain/workspace-domains/workspace-domains.module';
import { ApplicationModule } from 'src/engine/core-modules/application/application.module';
import { CacheLockModule } from 'src/engine/core-modules/cache-lock/cache-lock.module';
import { PermissionsModule } from 'src/engine/permissions/permissions.module';
import { ApplicationPackageModule } from 'src/engine/core-modules/application/application-package/application-package.module';
import { WorkspaceFrontComponentDependenciesService } from 'src/engine/metadata-modules/ai/ai-front-component/workspace-front-component-dependencies.service';
import { FrontComponentCompilerService } from 'src/engine/metadata-modules/ai/ai-front-component/front-component-compiler.service';
import { RecordCrudModule } from 'src/engine/core-modules/record-crud/record-crud.module';
import { AiFrontComponentController } from 'src/engine/metadata-modules/ai/ai-front-component/ai-front-component.controller';
import { AiFrontComponentService } from 'src/engine/metadata-modules/ai/ai-front-component/ai-front-component.service';
import { GetFrontComponentUiDocsTool } from 'src/engine/metadata-modules/ai/ai-front-component/tools/get-front-component-ui-docs.tool';
import { GetFrontComponentDraftTool } from 'src/engine/metadata-modules/ai/ai-front-component/tools/get-front-component-draft.tool';
import { PreviewFrontComponentTool } from 'src/engine/metadata-modules/ai/ai-front-component/tools/preview-front-component.tool';
import { PublishFrontComponentTool } from 'src/engine/metadata-modules/ai/ai-front-component/tools/publish-front-component.tool';

@Module({
  imports: [
    TypeORMModule,
    TypeOrmModule.forFeature([FrontComponentEntity]),
    FrontComponentModule,
    ApplicationModule,
    WorkspaceDomainsModule,
    ApplicationPackageModule,
    SdkClientModule,
    CacheLockModule,
    PermissionsModule,
    RecordCrudModule,
  ],
  controllers: [AiFrontComponentController],
  providers: [
    provideWorkspaceScopedRepository(FrontComponentEntity),
    AiFrontComponentService,
    GetFrontComponentUiDocsTool,
    GetFrontComponentDraftTool,
    PreviewFrontComponentTool,
    PublishFrontComponentTool,
    FrontComponentCompilerService,
    WorkspaceFrontComponentDependenciesService,
  ],
})
export class AiFrontComponentModule {}
