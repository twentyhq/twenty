import { SettingsFormTextInput } from '@/settings/components/SettingsFormTextInput';
import { isDefined } from 'twenty-shared/utils';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { type Control, Controller } from 'react-hook-form';

import { Select } from '@/ui/input/components/Select';

import { SettingsAccountsPasswordController } from '@/settings/accounts/components/SettingsAccountsPasswordController';
import { type ConnectionFormData } from '@/settings/accounts/types/ConnectionFormData';
import { type ConnectionFormValues } from '@/settings/accounts/types/ConnectionFormValues';
import { type AccountType } from 'twenty-shared/constants';
import { Section } from 'twenty-ui/components/layout';
import { MOBILE_VIEWPORT, themeCssVariables } from 'twenty-ui/theme';

const StyledFormContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[6]};
`;

const StyledConnectionSection = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[2]};
`;

const StyledSectionHeader = styled.div`
  margin-bottom: ${themeCssVariables.spacing[2]};
`;

const StyledSectionTitle = styled.h3`
  color: ${themeCssVariables.font.color.primary};
  font-size: ${themeCssVariables.font.size.md};
  font-weight: ${themeCssVariables.font.weight.medium};
  margin: 0;
  margin-bottom: ${themeCssVariables.spacing[1]};
`;

const StyledSectionDescription = styled.p`
  color: ${themeCssVariables.font.color.tertiary};
  font-size: ${themeCssVariables.font.size.sm};
  margin: 0;
`;

const StyledFieldRow = styled.div`
  display: flex;
  gap: ${themeCssVariables.spacing[3]};

  @media (max-width: ${MOBILE_VIEWPORT}px) {
    flex-direction: column;
  }
`;

const StyledFieldGroup = styled.div`
  flex: 1;
`;

type ProtocolSection = {
  protocol: AccountType;
  title: string;
  description: string;
  skipDescription: string;
  hostLabel: string;
  hostPlaceholder: string;
  usernameLabel: string;
  passwordLabel: string;
  port?: { label: string; placeholder: string; securityLabel: string };
};

type SettingsAccountsConnectionFormProps = {
  control: Control<ConnectionFormValues, unknown, ConnectionFormData>;
  isEditing: boolean;
  existingProtocols?: AccountType[];
};

export const SettingsAccountsConnectionForm = ({
  control,
  isEditing,
  existingProtocols = [],
}: SettingsAccountsConnectionFormProps) => {
  const { t } = useLingui();

  const [isProtocolPasswordBeingEdited, setIsProtocolPasswordBeingEdited] =
    useState<Record<AccountType, boolean>>({
      IMAP: false,
      SMTP: false,
      CALDAV: false,
    });

  const isPasswordInputDisabled = (protocol: AccountType) =>
    existingProtocols.includes(protocol) &&
    !isProtocolPasswordBeingEdited[protocol];

  const getDescription = () => {
    if (isEditing) {
      return t`Update your account's configuration. Configure any combination of IMAP, SMTP, and CalDAV as needed.`;
    }
    return t`You can set up any combination of IMAP (receiving emails), SMTP (sending emails), and CalDAV (calendar sync).`;
  };

  const protocolSections: ProtocolSection[] = [
    {
      protocol: 'IMAP',
      title: t`IMAP Configuration`,
      description: t`Configure IMAP settings to receive and sync your emails.`,
      skipDescription: t`Leave blank if you don't need to import emails.`,
      hostLabel: t`IMAP Server`,
      hostPlaceholder: t`imap.example.com`,
      usernameLabel: t`IMAP Username (Optional)`,
      passwordLabel: t`IMAP Password`,
      port: {
        label: t`IMAP Port`,
        placeholder: '993',
        securityLabel: t`IMAP Connection security`,
      },
    },
    {
      protocol: 'SMTP',
      title: t`SMTP Configuration`,
      description: t`Configure SMTP settings to send emails from your account.`,
      skipDescription: t`Leave blank if you don't need to send emails.`,
      hostLabel: t`SMTP Server`,
      hostPlaceholder: t`smtp.example.com`,
      usernameLabel: t`SMTP Username`,
      passwordLabel: t`SMTP Password`,
      port: {
        label: t`SMTP Port`,
        placeholder: '587',
        securityLabel: t`SMTP Connection security`,
      },
    },
    {
      protocol: 'CALDAV',
      title: t`CalDAV Configuration`,
      description: t`Configure CalDAV settings to sync your calendar events.`,
      skipDescription: t`Leave blank if you don't need calendar sync.`,
      hostLabel: t`CalDAV Server`,
      hostPlaceholder: t`caldav.example.com`,
      usernameLabel: t`CalDAV Username`,
      passwordLabel: t`CalDAV Password`,
    },
  ];

  return (
    <Section.Root>
      <Section.Header title={t`Mail Account`} description={getDescription()} />
      <StyledFormContainer>
        <SettingsFormTextInput
          name="name"
          control={control}
          instanceId="name-connection-form"
          label={t`Name`}
          placeholder={t`John Doe`}
        />

        <SettingsFormTextInput
          name="handle"
          control={control}
          instanceId="email-address-connection-form"
          label={t`Email Address`}
          placeholder={t`john.doe@example.com`}
        />

        {protocolSections.map(
          ({
            protocol,
            title,
            description,
            skipDescription,
            hostLabel,
            hostPlaceholder,
            usernameLabel,
            passwordLabel,
            port,
          }) => {
            const instanceIdPrefix = protocol.toLowerCase();

            return (
              <StyledConnectionSection key={protocol}>
                <StyledSectionHeader>
                  <StyledSectionTitle>{title}</StyledSectionTitle>
                  <StyledSectionDescription>
                    {description} {skipDescription}
                  </StyledSectionDescription>
                </StyledSectionHeader>

                <SettingsFormTextInput
                  name={`${protocol}.host`}
                  control={control}
                  instanceId={`${instanceIdPrefix}-host-connection-form`}
                  label={hostLabel}
                  placeholder={hostPlaceholder}
                />

                <SettingsFormTextInput
                  name={`${protocol}.username`}
                  control={control}
                  instanceId={`${instanceIdPrefix}-username-connection-form`}
                  ignorePasswordManagers
                  label={usernameLabel}
                  placeholder={t`john.doe`}
                />

                <SettingsAccountsPasswordController
                  protocol={protocol}
                  label={passwordLabel}
                  control={control}
                  disabled={isPasswordInputDisabled(protocol)}
                  onUnlock={() =>
                    setIsProtocolPasswordBeingEdited((previous) => ({
                      ...previous,
                      [protocol]: true,
                    }))
                  }
                />

                {isDefined(port) && (
                  <StyledFieldRow>
                    <StyledFieldGroup>
                      <SettingsFormTextInput
                        name={`${protocol}.port`}
                        control={control}
                        instanceId={`${instanceIdPrefix}-port-connection-form`}
                        label={port.label}
                        type="number"
                        placeholder={port.placeholder}
                        parseValue={Number}
                      />
                    </StyledFieldGroup>

                    <StyledFieldGroup>
                      <Controller
                        name={`${protocol}.connectionSecurity`}
                        control={control}
                        render={({ field }) => (
                          <Select
                            label={port.securityLabel}
                            options={[
                              { label: t`None`, value: 'NONE' },
                              { label: 'STARTTLS', value: 'STARTTLS' },
                              { label: 'SSL/TLS', value: 'SSL_TLS' },
                            ]}
                            value={field.value}
                            onChange={field.onChange}
                            dropdownId={`${instanceIdPrefix}-connection-security-dropdown`}
                          />
                        )}
                      />
                    </StyledFieldGroup>
                  </StyledFieldRow>
                )}
              </StyledConnectionSection>
            );
          },
        )}
      </StyledFormContainer>
    </Section.Root>
  );
};
