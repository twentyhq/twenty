import { Module } from '@nestjs/common';

import { CacheLockModule } from 'src/engine/core-modules/cache-lock/cache-lock.module';
import { FileTextExtractionDriverFactory } from 'src/engine/core-modules/file-text-extraction/file-text-extraction-driver.factory';
import { FileTextExtractionService } from 'src/engine/core-modules/file-text-extraction/services/file-text-extraction.service';
import { FileModule } from 'src/engine/core-modules/file/file.module';
import { LambdaNetworkService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-network.service';
import { ThrottlerModule } from 'src/engine/core-modules/throttler/throttler.module';

@Module({
  imports: [FileModule, CacheLockModule, ThrottlerModule],
  providers: [
    FileTextExtractionService,
    FileTextExtractionDriverFactory,
    LambdaNetworkService,
  ],
  exports: [FileTextExtractionService],
})
export class FileTextExtractionModule {}
