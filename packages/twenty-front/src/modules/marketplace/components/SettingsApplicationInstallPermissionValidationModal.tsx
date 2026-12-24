import { Dialog, Tooltip } from 'twenty-ui/primitives/surfaces';
import { DialogInstance } from '@/ui/layout/dialog/components/DialogInstance';
import { useApplicationNamesByUniversalIdentifier } from '@/applications/hooks/useApplicationNamesByUniversalIdentifier';
import { AppConnectionHeader } from '@/applications/components/AppConnectionHeader';
import { AuthorizeActionButtons } from '@/applications/components/AuthorizeActionButtons';
import { type ApplicationBillingPrice } from '~/generated-metadata/graphql';
import { useFormatApplicationBillingPriceAmount } from '@/marketplace/hooks/useFormatApplicationBillingPriceAmount';
import { type PlanPriceInclusion } from '@/marketplace/types/PlanPriceInclusion';
import { ApplicationPlanInclusionLine } from '@/marketplace/components/ApplicationPlanInclusionLine';
import { buildApplicationBillingSummary } from '@/marketplace/utils/buildApplicationBillingSummary';
import { buildApplicationCapabilitySummary } from '@/marketplace/utils/buildApplicationCapabilitySummary';
import { buildApplicationIframeMediaPermissionSummary } from '@/marketplace/utils/buildApplicationIframeMediaPermissionSummary';
import { type PermissionSummaryItem } from '@/marketplace/types/PermissionSummaryItem';
import { buildPermissionSummaryFromRoleManifest } from '@/marketplace/utils/buildPermissionSummaryFromRoleManifest';
import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { useDialog } from '@/ui/layout/dialog/hooks/useDialog';
import { TooltipDelay } from '@/ui/layout/tooltip/constants/TooltipDelay';
import { styled } from '@linaria/react';
import { useMemo } from 'react';
import { type RoleManifest } from 'twenty-shared/application';
import { type IframeMediaPermission } from 'twenty-shared/types';
import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';
import { InlineBanner } from 'twenty-ui/components/feedback';
import { LightButton } from 'twenty-ui/components/input';
import { IconAlertTriangle, IconChevronLeft } from 'twenty-ui/icon';
import { themeCssVariables } from 'twenty-ui/theme';
import { useLingui } from '@lingui/react/macro';

type MarketplaceAppObject = {
  universalIdentifier: string;
};

type SettingsApplicationInstallPermissionValidationModalProps = {
  modalInstanceId: string;
  appDisplayName: string;
  appLogoUrl?: string;
  defaultRole?: RoleManifest;
  appObjects?: MarketplaceAppObject[];
  requestedCapabilities?: string[];
  requestedIframeMediaPermissions?: readonly IframeMediaPermission[];
  billsCredits?: boolean;
  billingPrices?: ApplicationBillingPrice[];
  planPriceInclusions?: PlanPriceInclusion[] | null;
  isListed?: boolean;
  onAuthorize: () => void;
  isInstalling?: boolean;
};

const StyledFullscreenContainer = styled.div`
  align-items: center;
  background: ${themeCssVariables.background.secondary};
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow-y: auto;
  padding: ${themeCssVariables.spacing[16]} ${themeCssVariables.spacing[4]};
  position: relative;
  width: 100%;
`;

const StyledLightButton = styled(LightButton)`
  left: ${themeCssVariables.spacing[4]};
  position: fixed;
  top: ${themeCssVariables.spacing[4]};
`;

const StyledContent = styled.div`
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  margin: auto 0;
  max-width: 400px;
  width: 100%;
`;

const StyledAppConnectionHeaderContainer = styled.div`
  margin-bottom: ${themeCssVariables.spacing[4]};
`;

const StyledTitle = styled.div`
  color: ${themeCssVariables.font.color.primary};
  font-size: ${themeCssVariables.font.size.lg};
  font-weight: ${themeCssVariables.font.weight.semiBold};
  margin-bottom: ${themeCssVariables.spacing[6]};
  text-align: center;
`;

const StyledNotListedBannerContainer = styled.div`
  margin-bottom: ${themeCssVariables.spacing[4]};
`;

const StyledPermissionsCard = styled.div`
  background: ${themeCssVariables.background.primary};
  border: 1px solid ${themeCssVariables.border.color.medium};
  border-radius: ${themeCssVariables.border.radius.md};
  margin-bottom: ${themeCssVariables.spacing[6]};
  padding: ${themeCssVariables.spacing[4]};
`;

const StyledPermissionsTitle = styled.div`
  color: ${themeCssVariables.font.color.primary};
  font-size: ${themeCssVariables.font.size.md};
  font-weight: ${themeCssVariables.font.weight.medium};
  margin-bottom: ${themeCssVariables.spacing[3]};
`;

const StyledPermissionRow = styled.div`
  align-items: center;
  color: ${themeCssVariables.font.color.secondary};
  display: flex;
  font-size: ${themeCssVariables.font.size.md};
  gap: ${themeCssVariables.spacing[2]};
  padding: ${themeCssVariables.spacing[2]} 0;
`;

const StyledPermissionText = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing['0.5']};
`;

const StyledPermissionIcon = styled.div`
  color: ${themeCssVariables.accent.accent9};
  display: flex;
`;

const StyledPermissionLabel = styled.span`
  border-radius: ${themeCssVariables.border.radius.sm};
  cursor: default;

  &:focus-visible {
    outline: 1px solid ${themeCssVariables.accent.accent9};
  }
`;

const StyledEmphasis = styled.span`
  color: ${themeCssVariables.font.color.primary};
  font-weight: ${themeCssVariables.font.weight.semiBold};
`;

const renderPermissionLabel = ({ label, emphasis }: PermissionSummaryItem) => {
  if (!isNonEmptyString(emphasis) || !label.includes(emphasis)) {
    return label;
  }

  const [before, ...after] = label.split(emphasis);

  return (
    <span>
      {before}
      <StyledEmphasis>{emphasis}</StyledEmphasis>
      {after.join(emphasis)}
    </span>
  );
};

const StyledObjectListTitle = styled.div`
  margin-bottom: ${themeCssVariables.spacing[1]};
`;

const StyledObjectList = styled.ul`
  list-style: disc;
  margin: 0;
  padding-left: ${themeCssVariables.spacing[4]};
`;

export const SettingsApplicationInstallPermissionValidationModal = ({
  modalInstanceId,
  appDisplayName,
  appLogoUrl,
  defaultRole,
  appObjects,
  requestedCapabilities = [],
  requestedIframeMediaPermissions = [],
  billsCredits = false,
  billingPrices,
  planPriceInclusions,
  isListed = false,
  onAuthorize,
  isInstalling,
}: SettingsApplicationInstallPermissionValidationModalProps) => {
  const { t } = useLingui();
  const { formatApplicationBillingPriceAmount } =
    useFormatApplicationBillingPriceAmount();
  const { closeDialog } = useDialog();

  const { objectMetadataItems } = useObjectMetadataItems();
  const applicationNamesByUniversalIdentifier =
    useApplicationNamesByUniversalIdentifier();

  const objectLabelsByUniversalIdentifier = useMemo(
    (): Record<string, string> =>
      Object.fromEntries(
        objectMetadataItems.map(({ universalIdentifier, labelSingular }) => [
          universalIdentifier,
          labelSingular,
        ]),
      ),
    [objectMetadataItems],
  );

  const appObjectUniversalIdentifiers = useMemo(
    () =>
      new Set(
        (appObjects ?? []).map(
          ({ universalIdentifier }) => universalIdentifier,
        ),
      ),
    [appObjects],
  );

  const permissionItems: PermissionSummaryItem[] = useMemo(() => {
    const rolePermissionItems = defaultRole
      ? buildPermissionSummaryFromRoleManifest({
          defaultRole,
          objectLabelsByUniversalIdentifier,
          applicationNamesByUniversalIdentifier,
          appObjectUniversalIdentifiers,
        })
      : [];

    return [
      ...buildApplicationBillingSummary({
        billsCredits,
        billingPrices: billingPrices ?? [],
        planPriceInclusions: planPriceInclusions ?? [],
        formatAmount: formatApplicationBillingPriceAmount,
      }),
      ...rolePermissionItems,
      ...buildApplicationCapabilitySummary(requestedCapabilities),
      ...buildApplicationIframeMediaPermissionSummary(
        requestedIframeMediaPermissions,
      ),
    ];
    // The summary builders translate through the global i18n
  }, [
    t,
    requestedCapabilities,
    requestedIframeMediaPermissions,
    defaultRole,
    objectLabelsByUniversalIdentifier,
    applicationNamesByUniversalIdentifier,
    appObjectUniversalIdentifiers,
    billsCredits,
    billingPrices,
    planPriceInclusions,
    formatApplicationBillingPriceAmount,
  ]);

  const handleAuthorize = () => {
    closeDialog(modalInstanceId);
    onAuthorize();
  };

  const handleClose = () => {
    closeDialog(modalInstanceId);
  };

  return (
    <DialogInstance
      dialogId={modalInstanceId}
      dismissible
      onClose={handleClose}
      renderInDocumentBody
    >
      {({ onKeyDown }) => (
        <Dialog.Popup
          aria-label={t`Install ${appDisplayName} on your workspace`}
          onKeyDown={onKeyDown}
          size="fullscreen"
        >
          <StyledFullscreenContainer>
            <StyledLightButton
              startIcon={<IconChevronLeft />}
              onClick={handleClose}
            >{t`Back to settings`}</StyledLightButton>

            <StyledContent>
              <StyledAppConnectionHeaderContainer>
                <AppConnectionHeader
                  appLogoUrl={appLogoUrl}
                  appName={appDisplayName}
                />
              </StyledAppConnectionHeaderContainer>

              <StyledTitle>
                {t`Install ${appDisplayName} on your workspace`}
              </StyledTitle>

              {!isListed && (
                <StyledNotListedBannerContainer>
                  <InlineBanner
                    status="warning"
                    layout="compact"
                    icon={<IconAlertTriangle aria-hidden="true" />}
                  >{t`This application is not listed on the marketplace and has not been reviewed by Twenty. Use at your own risk.`}</InlineBanner>
                </StyledNotListedBannerContainer>
              )}

              {permissionItems.length > 0 && (
                <StyledPermissionsCard>
                  <StyledPermissionsTitle>
                    {t`${appDisplayName} would like to:`}
                  </StyledPermissionsTitle>
                  {permissionItems.map((item) => (
                    <StyledPermissionRow key={item.label}>
                      <StyledPermissionIcon>
                        <item.Icon size={16} aria-hidden />
                      </StyledPermissionIcon>
                      {isDefined(item.details) ? (
                        <Tooltip
                          content={
                            <>
                              <StyledObjectListTitle>
                                {item.details.title}
                              </StyledObjectListTitle>
                              <StyledObjectList>
                                {item.details.items.map((detailItem) => (
                                  <li key={detailItem}>{detailItem}</li>
                                ))}
                              </StyledObjectList>
                            </>
                          }
                          arrow
                          side="top"
                          delay={TooltipDelay.shortDelay}
                          positionMethod="fixed"
                        >
                          <StyledPermissionLabel tabIndex={0}>
                            {renderPermissionLabel(item)}
                          </StyledPermissionLabel>
                        </Tooltip>
                      ) : (
                        <StyledPermissionText>
                          <div>{renderPermissionLabel(item)}</div>
                          {item.planInclusionLabels?.map((label) => (
                            <ApplicationPlanInclusionLine
                              key={label}
                              label={label}
                            />
                          ))}
                        </StyledPermissionText>
                      )}
                    </StyledPermissionRow>
                  ))}
                </StyledPermissionsCard>
              )}

              <AuthorizeActionButtons
                onCancel={handleClose}
                onAuthorize={handleAuthorize}
                isLoading={isInstalling}
              />
            </StyledContent>
          </StyledFullscreenContainer>
        </Dialog.Popup>
      )}
    </DialogInstance>
  );
};
