import { HashAlgorithms, KeyEncodings } from 'otplib/core';
import { z } from 'zod';

import { type PlaintextString } from 'src/engine/core-modules/secret-encryption/branded-strings/plaintext-string.type';
import { type OTPStatus } from 'src/engine/core-modules/two-factor-authentication/strategies/otp/otp.constants';

export const TOTP_DEFAULT_CONFIGURATION = {
  algorithm: HashAlgorithms.SHA1,
  digits: 6,
  encodings: KeyEncodings.HEX, // Keep as hex - this is correct for @otplib/core
  window: 1,
  step: 30,
};

export type TotpContext = {
  status: OTPStatus;
  secret: PlaintextString;
};

export type TOTPStrategyConfig = z.infer<typeof TOTP_STRATEGY_CONFIG_SCHEMA>;

export const TOTP_STRATEGY_CONFIG_SCHEMA = z.object({
  algorithm: z
    .enum(HashAlgorithms, {
      error: () =>
        'Invalid algorithm specified. Must be SHA1, SHA256, or SHA512.',
    })
    .optional(),
  digits: z
    .int({
      error: 'Digits must be a whole number.',
    })
    .min(6, {
      error: 'Digits must be at least 6.',
    })
    .max(8, {
      error: 'Digits cannot be more than 8.',
    })
    .optional(),
  encodings: z
    .enum(KeyEncodings, {
      error: () => 'Invalid encoding specified.',
    })
    .optional(),
  window: z.int().min(0).optional(),
  step: z.int().min(1).optional(),
  epoch: z.int().min(0).optional(),
});
