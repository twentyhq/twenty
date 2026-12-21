import { ArgsType, Field } from '@nestjs/graphql';

import {
  IsJSON,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import { PARTNER_PATTERN } from 'twenty-shared/constants';

import { UserCredentialsInput } from 'src/engine/core-modules/auth/dto/user-credentials.input';
import { BILLING_CHECKOUT_SESSION_MAX_LENGTH } from 'src/engine/core-modules/email-verification/constants/billing-checkout-session-max-length.constant';

@ArgsType()
export class SignUpWithoutWorkspaceInput extends UserCredentialsInput {
  @Field(() => String, { nullable: true })
  @IsString()
  @IsOptional()
  @Matches(PARTNER_PATTERN)
  affiliatePartnerName?: string;

  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsJSON()
  @MaxLength(BILLING_CHECKOUT_SESSION_MAX_LENGTH)
  billingCheckoutSession?: string;
}
