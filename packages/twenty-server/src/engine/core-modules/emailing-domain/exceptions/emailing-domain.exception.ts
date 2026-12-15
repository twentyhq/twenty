import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { assertUnreachable } from 'twenty-shared/utils';

import { CustomException } from 'src/utils/custom-exception';

export enum EmailingDomainExceptionCode {
  EMAILING_DOMAIN_ALREADY_REGISTERED = 'EMAILING_DOMAIN_ALREADY_REGISTERED',
  EMAILING_DOMAIN_MUST_BE_A_COMPANY_DOMAIN = 'EMAILING_DOMAIN_MUST_BE_A_COMPANY_DOMAIN',
  EMAILING_DOMAIN_NOT_VERIFIED = 'EMAILING_DOMAIN_NOT_VERIFIED',
  EMAILING_DOMAIN_UNSUBSCRIBE_NOT_READY = 'EMAILING_DOMAIN_UNSUBSCRIBE_NOT_READY',
  EMAILING_DOMAIN_CAMPAIGN_SENDING = 'EMAILING_DOMAIN_CAMPAIGN_SENDING',
  MESSAGE_SUPPRESSION_NOT_FOUND = 'MESSAGE_SUPPRESSION_NOT_FOUND',
  MESSAGE_SUPPRESSION_NOT_REMOVABLE = 'MESSAGE_SUPPRESSION_NOT_REMOVABLE',
  MESSAGE_CAMPAIGN_NOT_FOUND = 'MESSAGE_CAMPAIGN_NOT_FOUND',
  MESSAGE_CAMPAIGN_NOT_SENDABLE = 'MESSAGE_CAMPAIGN_NOT_SENDABLE',
  MESSAGE_CAMPAIGN_INSUFFICIENT_CREDITS = 'MESSAGE_CAMPAIGN_INSUFFICIENT_CREDITS',
  MESSAGE_CAMPAIGN_SUBSCRIPTION_INACTIVE = 'MESSAGE_CAMPAIGN_SUBSCRIPTION_INACTIVE',
  MESSAGE_CAMPAIGN_USAGE_LIMIT_REACHED = 'MESSAGE_CAMPAIGN_USAGE_LIMIT_REACHED',
  MESSAGE_CAMPAIGN_REQUIRES_PAID_PLAN = 'MESSAGE_CAMPAIGN_REQUIRES_PAID_PLAN',
  MESSAGE_CAMPAIGN_NOT_CANCELABLE = 'MESSAGE_CAMPAIGN_NOT_CANCELABLE',
  MESSAGE_CAMPAIGN_SCHEDULE_NOT_IN_FUTURE = 'MESSAGE_CAMPAIGN_SCHEDULE_NOT_IN_FUTURE',
  MESSAGE_CAMPAIGN_RECOVERY_FAILED = 'MESSAGE_CAMPAIGN_RECOVERY_FAILED',
}

const getEmailingDomainExceptionUserFriendlyMessage = (
  code: EmailingDomainExceptionCode,
) => {
  switch (code) {
    case EmailingDomainExceptionCode.EMAILING_DOMAIN_ALREADY_REGISTERED:
      return msg`Registered by another workspace.`;
    case EmailingDomainExceptionCode.EMAILING_DOMAIN_MUST_BE_A_COMPANY_DOMAIN:
      return msg`Use a company domain. Public email providers cannot be verified for sending.`;
    case EmailingDomainExceptionCode.EMAILING_DOMAIN_NOT_VERIFIED:
      return msg`No verified sending domain matches this from address.`;
    case EmailingDomainExceptionCode.EMAILING_DOMAIN_UNSUBSCRIBE_NOT_READY:
      return msg`Marketing sending is on hold until the unsubscribe domain is verified.`;
    case EmailingDomainExceptionCode.EMAILING_DOMAIN_CAMPAIGN_SENDING:
      return msg`A campaign is still sending. Wait for it to finish or cancel it before removing this sender.`;
    case EmailingDomainExceptionCode.MESSAGE_SUPPRESSION_NOT_FOUND:
      return msg`This suppressed address no longer exists.`;
    case EmailingDomainExceptionCode.MESSAGE_SUPPRESSION_NOT_REMOVABLE:
      return msg`This address cannot be removed from the suppression list.`;
    case EmailingDomainExceptionCode.MESSAGE_CAMPAIGN_NOT_FOUND:
      return msg`This campaign no longer exists.`;
    case EmailingDomainExceptionCode.MESSAGE_CAMPAIGN_INSUFFICIENT_CREDITS:
      return msg`This campaign needs more email credits than your workspace has left. Top up your credits or send to a smaller list.`;
    case EmailingDomainExceptionCode.MESSAGE_CAMPAIGN_SUBSCRIPTION_INACTIVE:
      return msg`This campaign cannot be sent while the workspace subscription is inactive.`;
    case EmailingDomainExceptionCode.MESSAGE_CAMPAIGN_USAGE_LIMIT_REACHED:
      return msg`This campaign is stopped by an email usage limit set on this workspace. Raise the limit or send to a smaller list.`;
    case EmailingDomainExceptionCode.MESSAGE_CAMPAIGN_REQUIRES_PAID_PLAN:
      return msg`Sending campaigns is available once your workspace is on a paid plan and has been billed.`;
    case EmailingDomainExceptionCode.MESSAGE_CAMPAIGN_NOT_SENDABLE:
      return msg`This campaign cannot be sent. It may be missing a sender, subject or recipient list, or it was already sent.`;
    case EmailingDomainExceptionCode.MESSAGE_CAMPAIGN_NOT_CANCELABLE:
      return msg`Only a scheduled or sending campaign can be canceled.`;
    case EmailingDomainExceptionCode.MESSAGE_CAMPAIGN_SCHEDULE_NOT_IN_FUTURE:
      return msg`Pick a send time in the future.`;
    case EmailingDomainExceptionCode.MESSAGE_CAMPAIGN_RECOVERY_FAILED:
      return msg`Some campaigns could not be recovered.`;
    default:
      assertUnreachable(code);
  }
};

export class EmailingDomainException extends CustomException<EmailingDomainExceptionCode> {
  constructor(
    message: string,
    code: EmailingDomainExceptionCode,
    { userFriendlyMessage }: { userFriendlyMessage?: MessageDescriptor } = {},
  ) {
    super(message, code, {
      userFriendlyMessage:
        userFriendlyMessage ??
        getEmailingDomainExceptionUserFriendlyMessage(code),
    });
  }
}
