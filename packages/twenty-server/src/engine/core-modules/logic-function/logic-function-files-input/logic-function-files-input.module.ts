import { Module } from '@nestjs/common';

import { FileModule } from 'src/engine/core-modules/file/file.module';
import { LogicFunctionFilesInputService } from 'src/engine/core-modules/logic-function/logic-function-files-input/services/logic-function-files-input.service';

@Module({
  imports: [FileModule],
  providers: [LogicFunctionFilesInputService],
  exports: [LogicFunctionFilesInputService],
})
export class LogicFunctionFilesInputModule {}
