import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { OAuthClientInstallRequestEntity } from 'src/engine/core-modules/application/application-oauth/oauth-client-install/oauth-client-install-request.entity';

@Module({
  imports: [TypeOrmModule.forFeature([OAuthClientInstallRequestEntity])],
})
export class OAuthClientInstallModule {}
