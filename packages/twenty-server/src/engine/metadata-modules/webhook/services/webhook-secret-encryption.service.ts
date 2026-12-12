import { Injectable } from '@nestjs/common';

import { type EncryptedString } from 'src/engine/core-modules/secret-encryption/branded-strings/encrypted-string.type';
import { isEncryptedString } from 'src/engine/core-modules/secret-encryption/branded-strings/is-encrypted-string.util';
import { type PlaintextString } from 'src/engine/core-modules/secret-encryption/branded-strings/plaintext-string.type';
import { SecretEncryptionService } from 'src/engine/core-modules/secret-encryption/secret-encryption.service';

@Injectable()
export class WebhookSecretEncryptionService {
  constructor(
    private readonly secretEncryptionService: SecretEncryptionService,
  ) {}

  encrypt({
    secret,
    workspaceId,
  }: {
    secret: string;
    workspaceId: string;
  }): EncryptedString {
    return this.secretEncryptionService.encryptVersioned(
      secret as PlaintextString,
      { workspaceId },
    );
  }

  // TODO(@FelixMalfait): drop the plaintext branch once 2.72 leaves the upgrade window; rows, cached maps and queued jobs from before its backfill still hold plaintext
  decryptOrThrow({
    secret,
    workspaceId,
  }: {
    secret: EncryptedString;
    workspaceId: string;
  }): string {
    if (!isEncryptedString(secret)) {
      return secret;
    }

    return this.secretEncryptionService.decryptVersionedOrThrow(secret, {
      workspaceId,
    });
  }
}
