import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { useMemo } from 'react';
import { type ApplicationProposal } from 'twenty-shared/ai';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { InlineBanner } from 'twenty-ui/components/feedback';
import {
  IconAlertTriangle,
  IconBox,
  IconKey,
  IconRosetteDiscountCheck,
  IconSettings,
  IconSparkles,
} from 'twenty-ui/icon';
import { Avatar, Tag } from 'twenty-ui/primitives/data-display';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

import { useApplicationNamesByUniversalIdentifier } from '@/applications/hooks/useApplicationNamesByUniversalIdentifier';
import { AiChatApprovalInlinePreviousValue } from '@/ai-chat/tool-calls/components/AiChatApprovalInlinePreviousValue';
import { useFormatApplicationBillingPriceAmount } from '@/marketplace/hooks/useFormatApplicationBillingPriceAmount';
import { buildApplicationBillingSummary } from '@/marketplace/utils/buildApplicationBillingSummary';
import { buildApplicationCapabilitySummary } from '@/marketplace/utils/buildApplicationCapabilitySummary';
import { buildApplicationIframeMediaPermissionSummary } from '@/marketplace/utils/buildApplicationIframeMediaPermissionSummary';
import { buildPermissionSummaryFromRoleManifest } from '@/marketplace/utils/buildPermissionSummaryFromRoleManifest';
import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { getAbsoluteImageUrl } from '~/utils/image/getAbsoluteImageUrl';

const StyledContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[3]};
  padding: ${themeCssVariables.spacing[3]};
`;

const StyledHeader = styled.div`
  align-items: flex-start;
  display: flex;
  gap: ${themeCssVariables.spacing[3]};
`;

const StyledHeaderText = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: ${themeCssVariables.spacing['0.5']};
  min-width: 0;
`;

const StyledTitleRow = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: ${themeCssVariables.spacing[2]};
`;

const StyledName = styled.span`
  color: ${themeCssVariables.font.color.primary};
  font-weight: ${themeCssVariables.font.weight.semiBold};
`;

const StyledMeta = styled.span`
  color: ${themeCssVariables.font.color.tertiary};
  font-size: ${themeCssVariables.font.size.sm};
`;

const StyledDescription = styled.p`
  color: ${themeCssVariables.font.color.secondary};
  font-size: ${themeCssVariables.font.size.sm};
  line-height: ${themeCssVariables.text.lineHeight.md};
  margin: 0;
`;

const StyledSection = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[1]};
`;

const StyledSectionTitle = styled.span`
  color: ${themeCssVariables.font.color.tertiary};
  font-size: ${themeCssVariables.font.size.xs};
  font-weight: ${themeCssVariables.font.weight.semiBold};
`;

const StyledRow = styled.div`
  align-items: center;
  color: ${themeCssVariables.font.color.primary};
  display: flex;
  font-size: ${themeCssVariables.font.size.sm};
  gap: ${themeCssVariables.spacing[2]};
  min-width: 0;
`;

const StyledRowIcon = styled.span`
  color: ${themeCssVariables.font.color.tertiary};
  display: inline-flex;
  flex-shrink: 0;
`;

const StyledRowHint = styled.span`
  color: ${themeCssVariables.font.color.tertiary};
`;

const StyledValue = styled.span`
  font-family: ${themeCssVariables.code.font.family};
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

type AiChatToolCallApprovalApplicationDetailsProps = {
  application: ApplicationProposal;
  proposedValue?: string;
};

export const AiChatToolCallApprovalApplicationDetails = ({
  application,
  proposedValue,
}: AiChatToolCallApprovalApplicationDetailsProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const { formatApplicationBillingPriceAmount } =
    useFormatApplicationBillingPriceAmount();
  const { objectMetadataItems } = useObjectMetadataItems();

  const {
    action,
    name,
    author,
    version,
    description,
    logoUrl,
    isReviewedByTwenty,
    hasMcpServers,
    role,
    objects,
    requestedCapabilities,
    requestedIframeMediaPermissions,
    billsCredits,
    billingPrices,
    variablesToConfigure,
    pricingDescription,
    variable,
  } = application;

  const applicationNamesByUniversalIdentifier =
    useApplicationNamesByUniversalIdentifier();

  const permissionItems = useMemo(() => {
    if (action !== 'install' && action !== 'approvePermissions') {
      return [];
    }

    const objectLabelsByUniversalIdentifier = Object.fromEntries([
      ...objectMetadataItems.map(({ universalIdentifier, labelPlural }) => [
        universalIdentifier,
        labelPlural,
      ]),
      ...objects.map(({ universalIdentifier, labelPlural }) => [
        universalIdentifier,
        labelPlural,
      ]),
    ]);

    const rolePermissionItems = isDefined(role)
      ? buildPermissionSummaryFromRoleManifest({
          defaultRole: role,
          objectLabelsByUniversalIdentifier,
          applicationNamesByUniversalIdentifier,
          appObjectUniversalIdentifiers: new Set(
            objects.map(({ universalIdentifier }) => universalIdentifier),
          ),
        })
      : [];

    if (action === 'approvePermissions') {
      return rolePermissionItems;
    }

    return [
      ...buildApplicationBillingSummary({
        billsCredits,
        billingPrices,
        formatAmount: formatApplicationBillingPriceAmount,
      }),
      ...rolePermissionItems,
      ...buildApplicationCapabilitySummary(requestedCapabilities),
      ...buildApplicationIframeMediaPermissionSummary(
        requestedIframeMediaPermissions,
      ),
    ];
  }, [
    action,
    role,
    objects,
    objectMetadataItems,
    applicationNamesByUniversalIdentifier,
    requestedCapabilities,
    requestedIframeMediaPermissions,
    billsCredits,
    billingPrices,
    formatApplicationBillingPriceAmount,
  ]);

  const getVariableHint = ({
    isSecret,
    isRequired,
  }: Pick<
    ApplicationProposal['variablesToConfigure'][number],
    'isSecret' | 'isRequired'
  >) => {
    if (isSecret) {
      return t`secret, you enter it in Settings`;
    }

    return isRequired ? t`required` : t`optional`;
  };

  const objectLabels = objects.map(({ labelPlural }) => labelPlural).join(', ');
  const metaParts = [
    isDefined(author) ? t`by ${author}` : undefined,
    isDefined(version) ? `v${version}` : undefined,
  ].filter(isDefined);

  return (
    <StyledContainer>
      <StyledHeader>
        <Avatar
          src={getAbsoluteImageUrl(logoUrl ?? null)}
          name={name}
          colorSeed={name}
          size="xl"
          shape="square"
        />
        <StyledHeaderText>
          <StyledTitleRow>
            <StyledName>{name}</StyledName>
            {isReviewedByTwenty && (
              <Tag
                color="gray"
                startIcon={
                  <IconRosetteDiscountCheck size={theme.icon.size.sm} />
                }
              >{t`Reviewed by Twenty`}</Tag>
            )}
            {hasMcpServers && <Tag color="gray">{t`MCP`}</Tag>}
          </StyledTitleRow>
          {isNonEmptyArray(metaParts) && (
            <StyledMeta>{metaParts.join(' · ')}</StyledMeta>
          )}
          {action === 'install' && isDefined(description) && (
            <StyledDescription>{description}</StyledDescription>
          )}
        </StyledHeaderText>
      </StyledHeader>

      {isNonEmptyArray(permissionItems) && (
        <StyledSection>
          <StyledSectionTitle>
            {action === 'approvePermissions'
              ? t`${name} also asks to`
              : t`${name} will be able to`}
          </StyledSectionTitle>
          {permissionItems.map((item) => (
            <StyledRow key={item.label}>
              <StyledRowIcon>
                <item.Icon size={theme.icon.size.md} aria-hidden />
              </StyledRowIcon>
              {isDefined(item.details)
                ? `${item.label} · ${item.details.items.join(', ')}`
                : item.label}
            </StyledRow>
          ))}
        </StyledSection>
      )}

      {action === 'install' && hasMcpServers && (
        <StyledSection>
          <StyledSectionTitle>{t`Gives the AI`}</StyledSectionTitle>
          <StyledRow>
            <StyledRowIcon>
              <IconSparkles size={theme.icon.size.md} aria-hidden />
            </StyledRowIcon>
            {t`Tools from ${name}`}
          </StyledRow>
        </StyledSection>
      )}

      {action === 'install' && isNonEmptyArray(objects) && (
        <StyledSection>
          <StyledSectionTitle>{t`Adds to your workspace`}</StyledSectionTitle>
          <StyledRow>
            <StyledRowIcon>
              <IconBox size={theme.icon.size.md} aria-hidden />
            </StyledRowIcon>
            {objectLabels}
          </StyledRow>
        </StyledSection>
      )}

      {action === 'install' && isNonEmptyArray(variablesToConfigure) && (
        <StyledSection>
          <StyledSectionTitle>{t`To set up after installing`}</StyledSectionTitle>
          {variablesToConfigure.map(({ key, label, isSecret, isRequired }) => (
            <StyledRow key={key}>
              <StyledRowIcon>
                {isSecret ? (
                  <IconKey size={theme.icon.size.md} aria-hidden />
                ) : (
                  <IconSettings size={theme.icon.size.md} aria-hidden />
                )}
              </StyledRowIcon>
              {label}
              <StyledRowHint>
                {getVariableHint({ isSecret, isRequired })}
              </StyledRowHint>
            </StyledRow>
          ))}
        </StyledSection>
      )}

      {action === 'install' && isDefined(pricingDescription) && (
        <StyledDescription>{pricingDescription}</StyledDescription>
      )}

      {action === 'install' && !isReviewedByTwenty && (
        <InlineBanner
          status="warning"
          layout="compact"
          icon={<IconAlertTriangle aria-hidden="true" />}
        >{t`This application has not been reviewed by Twenty.`}</InlineBanner>
      )}

      {action === 'uninstall' && (
        <InlineBanner
          status="error"
          layout="compact"
          icon={<IconAlertTriangle aria-hidden="true" />}
        >
          {isNonEmptyArray(objects)
            ? t`Removes ${objectLabels} and all their records. This cannot be undone.`
            : t`Removes the app and everything it added. This cannot be undone.`}
        </InlineBanner>
      )}

      {action === 'updateVariable' && isDefined(variable) && (
        <StyledSection>
          <StyledSectionTitle>{variable.label}</StyledSectionTitle>
          <StyledRow>
            {isDefined(variable.currentValue) && (
              <AiChatApprovalInlinePreviousValue>
                <StyledValue>{variable.currentValue}</StyledValue>
              </AiChatApprovalInlinePreviousValue>
            )}
            <StyledValue>{proposedValue ?? ''}</StyledValue>
          </StyledRow>
        </StyledSection>
      )}
    </StyledContainer>
  );
};
