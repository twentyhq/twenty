import { Module } from '@nestjs/common';

import { ApplicationTranslationCatalogModule } from 'src/engine/metadata-modules/application-translation-catalog/application-translation-catalog.module';

import { ApplicationRegistrationModule } from 'src/engine/core-modules/application/application-registration/application-registration.module';
import { ApplicationRegistrationVariableModule } from 'src/engine/core-modules/application/application-registration-variable/application-registration-variable.module';
import { DataloaderService } from 'src/engine/dataloaders/dataloader.service';
import { FieldMetadataConnectionLoaderFactory } from 'src/engine/dataloaders/factories/field-metadata-connection-loader.factory';
import { IndexMetadataConnectionLoaderFactory } from 'src/engine/dataloaders/factories/index-metadata-connection-loader.factory';
import { WorkspaceManyOrAllFlatEntityMapsCacheModule } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.module';
import { FlatEntityMapsVisibleToCallerModule } from 'src/engine/permissions/metadata-permissions/flat-entity-maps-visible-to-caller.module';
import { RowLevelPermissionModule } from 'src/engine/metadata-modules/row-level-permission-predicate/row-level-permission.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';

@Module({
  imports: [
    ApplicationTranslationCatalogModule,
    WorkspaceManyOrAllFlatEntityMapsCacheModule,
    FlatEntityMapsVisibleToCallerModule,
    ApplicationRegistrationModule,
    ApplicationRegistrationVariableModule,
    RowLevelPermissionModule,
    WorkspaceCacheModule,
  ],
  providers: [
    DataloaderService,
    FieldMetadataConnectionLoaderFactory,
    IndexMetadataConnectionLoaderFactory,
  ],
  exports: [DataloaderService],
})
export class DataloaderModule {}
