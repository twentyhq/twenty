import { Module } from '@nestjs/common';

import { FileTextExtractionService } from 'src/engine/core-modules/file-text-extraction/services/file-text-extraction.service';
import { FileModule } from 'src/engine/core-modules/file/file.module';
import { IsolatedFunctionModule } from 'src/engine/core-modules/isolated-function/isolated-function.module';
import { ThrottlerModule } from 'src/engine/core-modules/throttler/throttler.module';

@Module({
  imports: [FileModule, IsolatedFunctionModule, ThrottlerModule],
  providers: [FileTextExtractionService],
  exports: [FileTextExtractionService],
})
export class FileTextExtractionModule {}
