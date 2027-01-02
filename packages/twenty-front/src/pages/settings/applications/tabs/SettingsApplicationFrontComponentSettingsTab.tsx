import { isNonEmptyString } from '@sniptt/guards';
import { type FindOneApplicationQuery } from '~/generated-metadata/graphql';
import { SettingsApplicationDetailRowsSection } from '~/pages/settings/applications/components/SettingsApplicationDetailRowsSection';
import { styled } from '@linaria/react';
import { Section } from 'twenty-ui/components/layout';
import { themeCssVariables } from 'twenty-ui/theme';
import { useLingui } from '@lingui/react/macro';

type SettingsApplicationFrontComponentSettingsTabProps = {
  frontComponent: NonNullable<
    NonNullable<
      FindOneApplicationQuery['findOneApplication']['frontComponents']
    >[number]
  >;
};

const StyledDescription = styled.div`
  color: ${themeCssVariables.font.color.secondary};
  font-size: ${themeCssVariables.font.size.md};
  line-height: 1.5;
  white-space: pre-wrap;
`;

export const SettingsApplicationFrontComponentSettingsTab = ({
  frontComponent,
}: SettingsApplicationFrontComponentSettingsTabProps) => {
  const { t } = useLingui();
  const trimmedDescription = frontComponent.description?.trim();

  return (
    <>
      {isNonEmptyString(trimmedDescription) && (
        <Section.Root>
          <Section.Header
            title={t`About`}
            description={t`Description provided by the application`}
          />
          <StyledDescription>{trimmedDescription}</StyledDescription>
        </Section.Root>
      )}
      <SettingsApplicationDetailRowsSection
        description={t`Build and runtime metadata for this component`}
        tableSectionTitle={t`Front component`}
        rows={[
          {
            label: t`Component name`,
            value: frontComponent.componentName,
            isMonospace: true,
          },
          {
            label: t`Universal identifier`,
            value: frontComponent.universalIdentifier ?? t`Not set`,
            isMonospace: true,
          },
          {
            label: t`Headless`,
            value: frontComponent.isHeadless ? t`Yes` : t`No`,
          },
          {
            label: t`Uses SDK client`,
            value: frontComponent.usesSdkClient ? t`Yes` : t`No`,
          },
          {
            label: t`Build checksum`,
            value: frontComponent.builtComponentChecksum,
            isMonospace: true,
          },
          {
            label: t`Created`,
            value: new Date(frontComponent.createdAt).toLocaleString(),
          },
          {
            label: t`Updated`,
            value: new Date(frontComponent.updatedAt).toLocaleString(),
          },
        ]}
      />
    </>
  );
};
