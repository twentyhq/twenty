import { Module } from '@nestjs/common';

import { FlatFieldMetadataTypeValidatorService } from 'src/engine/metadata-modules/flat-field-metadata/services/flat-field-metadata-type-validator.service';
import { FlatPageLayoutWidgetTypeValidatorService } from 'src/engine/metadata-modules/flat-page-layout-widget/services/flat-page-layout-widget-type-validator.service';
import { FLAT_ENTITY_VALIDATOR_BY_METADATA_NAME } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/constants/flat-entity-validator-by-metadata-name.constant';

@Module({
  providers: [
    FlatFieldMetadataTypeValidatorService,
    FlatPageLayoutWidgetTypeValidatorService,
    ...Object.values(FLAT_ENTITY_VALIDATOR_BY_METADATA_NAME),
  ],
  exports: Object.values(FLAT_ENTITY_VALIDATOR_BY_METADATA_NAME),
})
export class WorkspaceMigrationBuilderModule {}
