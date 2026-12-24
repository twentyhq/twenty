import { AppChip } from '@/applications/components/AppChip';
import { useNumberFormat } from '@/localization/hooks/useNumberFormat';
import { ApplicationPlanInclusionLine } from '@/marketplace/components/ApplicationPlanInclusionLine';
import { type ApplicationPricingLine } from '@/marketplace/types/ApplicationPricingLine';
import { type ApplicationContentLink } from '@/settings/applications/types/ApplicationContentLink';
import { getInstallCountEstimate } from '@/settings/applications/utils/getInstallCountEstimate';
import { TooltipDelay } from '@/ui/layout/tooltip/constants/TooltipDelay';
import { css } from '@linaria/core';
import { styled } from '@linaria/react';
import { Link } from 'react-router-dom';
import { plural } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import {
  emailSchema,
  isDefined,
  isNonEmptyArray,
  isSafeUrl,
} from 'twenty-shared/utils';
import { Tooltip } from 'twenty-ui/primitives/surfaces';
import { OverflowingTextWithTooltip } from 'twenty-ui/primitives/typography';
import {
  IconAlertTriangle,
  IconBrandNpm,
  type IconComponent,
  IconCurrencyDollar,
  IconDownload,
  IconLink,
  IconListDetails,
  IconMail,
  IconShare2,
  IconTag,
  IconUserCircle,
  IconVersions,
  IconWorld,
} from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';
import { useTheme, themeCssVariables } from 'twenty-ui/theme';
import { useLingui } from '@lingui/react/macro';

export type DeveloperLinks = {
  websiteUrl?: string;
  termsUrl?: string;
  emailSupport?: string;
  issueReportUrl?: string;
  sourcePackageUrl?: string;
};

type SettingsApplicationAboutSidebarProps = {
  applicationId?: string | null;
  logoUrl?: string | null;
  displayName: string;
  description?: string;
  onShare?: () => void;
  author?: string;
  version?: string;
  installCount?: number;
  category?: string;
  pricingDescription?: string;
  pricingLines?: ApplicationPricingLine[];
  isPaid?: boolean;
  developerLinks?: DeveloperLinks;
  contentLink?: ApplicationContentLink;
};

type AboutRow = {
  Icon: IconComponent;
  label: string;
  tooltip?: string;
};

type ResourceLink = AboutRow & {
  href: string;
};

const isResourceLinkUrl = (url: string | undefined): url is string =>
  isNonEmptyString(url) && isSafeUrl(url);

const isSupportEmail = (email: string | undefined): email is string =>
  isNonEmptyString(email) && emailSchema.safeParse(email.trim()).success;

const toTrimmedText = (text: string | undefined): string | undefined => {
  const trimmedText = text?.trim();

  return isNonEmptyString(trimmedText) ? trimmedText : undefined;
};

const StyledSidebar = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[5]};
  min-width: 0;
`;

const StyledHeader = styled.div`
  align-items: flex-start;
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[4]};
`;

const StyledIdentity = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[3]};
  width: 100%;
`;

const StyledName = styled.div`
  color: ${themeCssVariables.font.color.primary};
  font-size: ${themeCssVariables.font.size.md};
  font-weight: ${themeCssVariables.font.weight.medium};
  line-height: 1.4;
  min-width: 0;
`;

const StyledDescription = styled.div`
  color: ${themeCssVariables.font.color.tertiary};
  font-size: ${themeCssVariables.font.size.sm};
  line-height: 1.4;
  overflow-wrap: anywhere;
`;

const StyledSection = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[1]};
`;

const StyledSectionLabel = styled.div`
  align-items: center;
  color: ${themeCssVariables.font.color.tertiary};
  display: flex;
  font-size: ${themeCssVariables.font.size.sm};
  min-height: ${themeCssVariables.spacing[6]};
`;

const StyledRow = styled.div`
  align-items: center;
  color: ${themeCssVariables.font.color.secondary};
  cursor: default;
  display: flex;
  font-size: ${themeCssVariables.font.size.sm};
  font-weight: ${themeCssVariables.font.weight.medium};
  gap: ${themeCssVariables.spacing[1]};
  line-height: 1.4;
  min-height: ${themeCssVariables.spacing[6]};
`;

const sidebarLinkClassName = css`
  align-items: center;
  color: ${themeCssVariables.font.color.secondary};
  display: flex;
  font-size: ${themeCssVariables.font.size.sm};
  font-weight: ${themeCssVariables.font.weight.medium};
  gap: ${themeCssVariables.spacing[1]};
  line-height: 1.4;
  min-height: ${themeCssVariables.spacing[6]};
  text-decoration: none;

  &:hover {
    text-decoration: underline;
  }
`;

const StyledRowIcon = styled.div`
  display: flex;
  flex-shrink: 0;
`;

const StyledPricingLines = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing['0.5']};
`;

export const SettingsApplicationAboutSidebar = ({
  applicationId,
  logoUrl,
  displayName,
  description,
  onShare,
  author,
  version,
  installCount,
  category,
  pricingDescription,
  pricingLines = [],
  isPaid = false,
  developerLinks,
  contentLink,
}: SettingsApplicationAboutSidebarProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const { formatNumber } = useNumberFormat();

  const trimmedAuthor = toTrimmedText(author);
  const trimmedVersion = toTrimmedText(version);
  const trimmedCategory = toTrimmedText(category);
  const trimmedPricingDescription = toTrimmedText(pricingDescription);

  const getInstallCountRows = (): AboutRow[] => {
    if (!isDefined(installCount) || installCount <= 0) {
      return [];
    }

    const exactInstallCountLabel = plural(installCount, {
      one: `${formatNumber(installCount)} install`,
      other: `${formatNumber(installCount)} installs`,
    });
    const installCountEstimate = getInstallCountEstimate(installCount);

    if (!isDefined(installCountEstimate)) {
      return [{ Icon: IconDownload, label: exactInstallCountLabel }];
    }

    const estimatedInstallCount = formatNumber(installCountEstimate);

    return [
      {
        Icon: IconDownload,
        label: t`+${estimatedInstallCount} installs`,
        tooltip: exactInstallCountLabel,
      },
    ];
  };

  const aboutRows: AboutRow[] = [
    ...(isDefined(trimmedAuthor)
      ? [{ Icon: IconUserCircle, label: t`by ${trimmedAuthor}` }]
      : []),
    ...(isDefined(trimmedVersion)
      ? [{ Icon: IconVersions, label: trimmedVersion }]
      : []),
    ...getInstallCountRows(),
    ...(isDefined(trimmedCategory)
      ? [{ Icon: IconTag, label: trimmedCategory }]
      : []),
    ...(isPaid && !isNonEmptyArray(pricingLines)
      ? [
          {
            Icon: IconCurrencyDollar,
            label: t`Paid app`,
            tooltip: trimmedPricingDescription,
          },
        ]
      : []),
  ];

  const {
    websiteUrl,
    termsUrl,
    emailSupport,
    issueReportUrl,
    sourcePackageUrl,
  } = developerLinks ?? {};

  const resourceLinks: ResourceLink[] = [
    ...(isResourceLinkUrl(websiteUrl)
      ? [{ Icon: IconWorld, label: t`Website`, href: websiteUrl }]
      : []),
    ...(isResourceLinkUrl(termsUrl)
      ? [{ Icon: IconLink, label: t`Terms / Privacy`, href: termsUrl }]
      : []),
    ...(isSupportEmail(emailSupport)
      ? [
          {
            Icon: IconMail,
            label: t`Email support`,
            href: `mailto:${emailSupport.trim()}`,
          },
        ]
      : []),
    ...(isResourceLinkUrl(issueReportUrl)
      ? [
          {
            Icon: IconAlertTriangle,
            label: t`Report an issue`,
            href: issueReportUrl,
          },
        ]
      : []),
    ...(isResourceLinkUrl(sourcePackageUrl)
      ? [{ Icon: IconBrandNpm, label: t`Npm package`, href: sourcePackageUrl }]
      : []),
  ];

  return (
    <StyledSidebar>
      <StyledHeader>
        <AppChip
          applicationId={applicationId}
          logoUrl={logoUrl}
          fallbackApplicationData={{ name: displayName }}
          size="xxl"
          chipOnly
        />
        <StyledIdentity>
          <StyledName>
            <OverflowingTextWithTooltip text={displayName} />
          </StyledName>
          {isNonEmptyString(description) && (
            <StyledDescription>{description}</StyledDescription>
          )}
        </StyledIdentity>
        {isDefined(onShare) && (
          <Button
            startIcon={<IconShare2 />}
            variant="outline"
            size="sm"
            onClick={onShare}
          >{t`Share`}</Button>
        )}
      </StyledHeader>

      {(aboutRows.length > 0 || isPaid || isDefined(contentLink)) && (
        <StyledSection>
          <StyledSectionLabel>{t`About`}</StyledSectionLabel>
          {aboutRows.map(({ Icon, label, tooltip }) => (
            <StyledRow key={label}>
              <StyledRowIcon>
                <Icon size={theme.icon.size.sm} />
              </StyledRowIcon>
              <OverflowingTextWithTooltip
                text={label}
                tooltipContent={tooltip}
                isTooltipMultiline
                alwaysShowTooltip={isDefined(tooltip)}
              />
            </StyledRow>
          ))}
          {isPaid && isNonEmptyArray(pricingLines) && (
            <StyledRow>
              <StyledRowIcon>
                <IconCurrencyDollar size={theme.icon.size.sm} />
              </StyledRowIcon>
              <Tooltip
                content={
                  <StyledPricingLines>
                    {pricingLines.map(({ label, isPlanInclusion }, index) =>
                      isPlanInclusion ? (
                        <ApplicationPlanInclusionLine
                          key={index}
                          label={label}
                          isInTooltip
                        />
                      ) : (
                        <div key={index}>{label}</div>
                      ),
                    )}
                  </StyledPricingLines>
                }
                side="bottom"
                delay={TooltipDelay.mediumDelay}
              >
                <span>{t`Paid app`}</span>
              </Tooltip>
            </StyledRow>
          )}
          {isDefined(contentLink) && (
            <Link className={sidebarLinkClassName} to={contentLink.path}>
              <StyledRowIcon>
                <IconListDetails size={theme.icon.size.sm} />
              </StyledRowIcon>
              {plural(contentLink.itemCount, {
                one: `${formatNumber(contentLink.itemCount)} resource`,
                other: `${formatNumber(contentLink.itemCount)} resources`,
              })}
            </Link>
          )}
        </StyledSection>
      )}

      {resourceLinks.length > 0 && (
        <StyledSection>
          <StyledSectionLabel>{t`Resources`}</StyledSectionLabel>
          {resourceLinks.map(({ Icon, label, href }) => (
            <a
              className={sidebarLinkClassName}
              key={label}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
            >
              <StyledRowIcon>
                <Icon size={theme.icon.size.sm} />
              </StyledRowIcon>
              <OverflowingTextWithTooltip text={label} />
            </a>
          ))}
        </StyledSection>
      )}
    </StyledSidebar>
  );
};
