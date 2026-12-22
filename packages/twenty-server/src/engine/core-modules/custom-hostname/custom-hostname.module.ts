import { Module } from '@nestjs/common';

import { CustomHostnameDriverFactory } from 'src/engine/core-modules/custom-hostname/custom-hostname-driver.factory';
import { CustomHostnameService } from 'src/engine/core-modules/custom-hostname/services/custom-hostname.service';
import { DomainServerConfigModule } from 'src/engine/core-modules/domain/domain-server-config/domain-server-config.module';
@Module({
  imports: [DomainServerConfigModule],
  providers: [CustomHostnameDriverFactory, CustomHostnameService],
  exports: [CustomHostnameService],
})
export class CustomHostnameModule {}
