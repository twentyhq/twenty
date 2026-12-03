import { getForwardedEmailBody } from '@/activities/emails/utils/getForwardedEmailBody';
import { MessageParticipantRole } from 'twenty-shared/types';

describe('getForwardedEmailBody', () => {
  it('quotes the original message under a forwarded header', () => {
    const body = getForwardedEmailBody({
      subject: 'Billing question',
      text: 'How do I change my plan?',
      receivedAt: '2026-12-01T09:30:00',
      messageParticipants: [
        {
          role: MessageParticipantRole.FROM,
          handle: 'alice@example.com',
          displayName: 'Alice',
        },
        {
          role: MessageParticipantRole.TO,
          handle: 'marketing@company.com',
          displayName: '',
        },
        {
          role: MessageParticipantRole.TO,
          handle: 'Marketing@company.com',
          displayName: '',
        },
      ],
    });

    expect(body).toBe(
      [
        '',
        '---------- Forwarded message ---------',
        'From: Alice <alice@example.com>',
        'Date: Tue, Dec 1, 2026, 09:30 +00:00',
        'Subject: Billing question',
        'To: marketing@company.com',
        '',
        'How do I change my plan?',
      ].join('\n'),
    );
  });

  it('omits header lines that have no value', () => {
    const body = getForwardedEmailBody({
      subject: null,
      text: 'Hi',
      receivedAt: null,
      messageParticipants: [],
    });

    expect(body).toBe(
      ['', '---------- Forwarded message ---------', '', 'Hi'].join('\n'),
    );
  });
});
