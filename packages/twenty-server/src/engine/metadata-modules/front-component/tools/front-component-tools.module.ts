import { Module } from '@nestjs/common';

import { FrontComponentModule } from 'src/engine/metadata-modules/front-component/front-component.module';
import { ListFrontComponentsTool } from 'src/engine/metadata-modules/front-component/tools/list-front-components.tool';

@Module({
  imports: [FrontComponentModule],
  providers: [ListFrontComponentsTool],
})
export class FrontComponentToolsModule {}
