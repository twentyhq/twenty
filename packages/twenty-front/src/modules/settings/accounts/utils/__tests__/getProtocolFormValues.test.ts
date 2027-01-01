import { DEFAULT_PROTOCOL_FORM_VALUES } from '@/settings/accounts/constants/DefaultProtocolFormValues';
import { getProtocolFormValues } from '@/settings/accounts/utils/getProtocolFormValues';
import { getConnectionImapSmtpCalDavUpdateSchema } from '@/settings/accounts/validation-schemas/connectionImapSmtpCalDav';
import { EmailConnectionSecurity } from '~/generated-metadata/graphql';

describe('getProtocolFormValues', () => {
  it('should return the protocol defaults when nothing is saved', () => {
    expect(
      getProtocolFormValues({ protocol: 'SMTP', savedParameters: null }),
    ).toEqual(DEFAULT_PROTOCOL_FORM_VALUES.SMTP);
  });

  it('should use the saved values', () => {
    expect(
      getProtocolFormValues({
        protocol: 'IMAP',
        savedParameters: {
          host: 'imap.example.com',
          port: 143,
          username: 'jane',
          connectionSecurity: EmailConnectionSecurity.STARTTLS,
        },
      }),
    ).toEqual({
      host: 'imap.example.com',
      port: 143,
      username: 'jane',
      password: '',
      connectionSecurity: EmailConnectionSecurity.STARTTLS,
    });
  });

  it('should leave a username that was never saved empty instead of null', () => {
    const formValues = getProtocolFormValues({
      protocol: 'SMTP',
      savedParameters: {
        host: 'smtp.example.com',
        port: 587,
        username: null,
        connectionSecurity: EmailConnectionSecurity.STARTTLS,
      },
    });

    expect(formValues.username).toBeUndefined();
  });

  it('should fall back to the protocol default when no connection security was saved', () => {
    const formValues = getProtocolFormValues({
      protocol: 'IMAP',
      savedParameters: {
        host: 'imap.example.com',
        port: 993,
        connectionSecurity: null,
      },
    });

    expect(formValues.connectionSecurity).toBe(
      DEFAULT_PROTOCOL_FORM_VALUES.IMAP.connectionSecurity,
    );
  });

  it('should build values that pass validation when username and connection security were never saved', () => {
    const result = getConnectionImapSmtpCalDavUpdateSchema().safeParse({
      name: 'Work',
      handle: 'jane@example.com',
      IMAP: getProtocolFormValues({
        protocol: 'IMAP',
        savedParameters: {
          host: 'imap.example.com',
          port: 993,
          username: null,
          connectionSecurity: null,
        },
      }),
    });

    expect(result.success).toBe(true);
  });
});
