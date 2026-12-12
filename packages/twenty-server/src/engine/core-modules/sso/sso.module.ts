/* @license Enterprise */

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { BillingModule } from 'src/engine/core-modules/billing/billing.module';
import { EnterpriseModule } from 'src/engine/core-modules/enterprise/enterprise.module';
import { GuardRedirectModule } from 'src/engine/core-modules/guard-redirect/guard-redirect.module';
import { SecretEncryptionModule } from 'src/engine/core-modules/secret-encryption/secret-encryption.module';
import { SecureHttpClientModule } from 'src/engine/core-modules/secure-http-client/secure-http-client.module';
import { SsoService } from 'src/engine/core-modules/sso/services/sso.service';
import { SsoResolver } from 'src/engine/core-modules/sso/sso.resolver';
import { WorkspaceSsoIdentityProviderEntity } from 'src/engine/core-modules/sso/workspace-sso-identity-provider.entity';
import { PermissionsModule } from 'src/engine/permissions/permissions.module';
@Module({
  imports: [
    TypeOrmModule.forFeature([WorkspaceSsoIdentityProviderEntity]),
    BillingModule,
    EnterpriseModule,
    GuardRedirectModule,
    PermissionsModule,
    SecretEncryptionModule,
    SecureHttpClientModule,
  ],
  exports: [SsoService],
  providers: [SsoService, SsoResolver],
})
export class WorkspaceSsoModule {}
