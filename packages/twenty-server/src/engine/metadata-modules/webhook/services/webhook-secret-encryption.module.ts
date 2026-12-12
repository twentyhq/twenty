import { Module } from '@nestjs/common';

import { SecretEncryptionModule } from 'src/engine/core-modules/secret-encryption/secret-encryption.module';
import { WebhookSecretEncryptionService } from 'src/engine/metadata-modules/webhook/services/webhook-secret-encryption.service';

@Module({
  imports: [SecretEncryptionModule],
  providers: [WebhookSecretEncryptionService],
  exports: [WebhookSecretEncryptionService],
})
export class WebhookSecretEncryptionModule {}
