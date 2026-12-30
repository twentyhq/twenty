import { Module } from '@nestjs/common';

import { StandardEventAccessService } from 'src/engine/metadata-modules/event-metadata/services/standard-event-access.service';
import { PermissionsModule } from 'src/engine/permissions/permissions.module';

@Module({
  imports: [PermissionsModule],
  providers: [StandardEventAccessService],
  exports: [StandardEventAccessService],
})
export class StandardEventAccessModule {}
