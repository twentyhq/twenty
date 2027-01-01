import { Module } from '@nestjs/common';

import { FrontComponentModule } from 'src/engine/metadata-modules/front-component/front-component.module';
import { ListFrontComponentsTool } from 'src/engine/metadata-modules/front-component/tools/list-front-components.tool';
import { PermissionsModule } from 'src/engine/permissions/permissions.module';

@Module({
  imports: [FrontComponentModule, PermissionsModule],
  providers: [ListFrontComponentsTool],
})
export class FrontComponentToolsModule {}
