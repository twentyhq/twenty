import { Button } from 'twenty-ui/primitives/input';
import { useMarketplaceApps } from '@/marketplace/hooks/useMarketplaceApps';
import { SettingsEmptyPlaceholder } from '@/settings/components/SettingsEmptyPlaceholder';
import { SettingsSectionSkeletonLoader } from '@/settings/components/SettingsSectionSkeletonLoader';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { styled } from '@linaria/react';
import { plural } from '@lingui/core/macro';
import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { InlineBanner } from 'twenty-ui/components/feedback';
import { SearchInput } from 'twenty-ui/components/input';
import { Section } from 'twenty-ui/components/layout';
import { Dropdown } from 'twenty-ui/components/navigation';
import { SettingsRow } from 'twenty-ui/components/settings';
import { IconEyeOff } from 'twenty-ui/icon';
import { themeCssVariables } from 'twenty-ui/theme';
import { SettingsApplicationLoadErrorBanner } from '@/settings/applications/components/SettingsApplicationLoadErrorBanner';
import { APPLICATION_CATEGORY_SECTIONS } from '@/settings/applications/constants/ApplicationCategorySections';
import { SettingsAvailableApplicationCards } from '~/pages/settings/applications/components/SettingsAvailableApplicationCards';
import { filterMarketplaceApps } from '~/pages/settings/applications/utils/filterMarketplaceApps';
import { groupMarketplaceAppsByCategory } from '~/pages/settings/applications/utils/groupMarketplaceAppsByCategory';
import { SettingsSearchFilterTrigger } from '@/settings/components/SettingsSearchFilterTrigger';

const StyledSearchInputContainer = styled.div`
  padding-bottom: ${themeCssVariables.spacing[2]};
`;

const StyledUnlistedContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[3]};
`;

const StyledEmptyState = styled.div`
  align-items: center;
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[2]};
`;

export const SettingsApplicationsAvailableTab = () => {
  const { t } = useLingui();
  const [searchTerm, setSearchTerm] = useState('');
  const [showUnlisted, setShowUnlisted] = useState(false);

  const {
    data: marketplaceApps,
    isLoading,
    error,
    refetch,
  } = useMarketplaceApps();

  const hasSearchTerm = searchTerm.trim().length > 0;

  const textFilteredApplications = filterMarketplaceApps({
    marketplaceApps,
    searchTerm,
  });

  const listedApplications = textFilteredApplications.filter(
    (application) => application.isListed,
  );

  const unlistedApplications = textFilteredApplications.filter(
    (application) => !application.isListed,
  );

  if (isLoading) {
    return (
      <Section.Root>
        <SettingsSectionSkeletonLoader />
      </Section.Root>
    );
  }

  if (isDefined(error)) {
    return (
      <Section.Root>
        <SettingsApplicationLoadErrorBanner
          message={t`The marketplace could not be loaded. Check your connection and try again.`}
          onRetry={() => refetch().catch(() => undefined)}
        />
      </Section.Root>
    );
  }

  const showUnlistedHint =
    !showUnlisted &&
    listedApplications.length === 0 &&
    unlistedApplications.length > 0;

  const isEmpty =
    listedApplications.length === 0 &&
    (!showUnlisted || unlistedApplications.length === 0);

  const unlistedCount = unlistedApplications.length;

  const getEmptyStateMessage = () => {
    if (showUnlistedHint) {
      return plural(unlistedCount, {
        one: 'No listed application matches. # unlisted application is available.',
        other:
          'No listed application matches. # unlisted applications are available.',
      });
    }

    if (hasSearchTerm) {
      return t`No application matches your search`;
    }

    return t`No applications available yet`;
  };

  return (
    <>
      <Section.Root>
        <StyledSearchInputContainer>
          <SearchInput
            placeholder={t`Search an application`}
            value={searchTerm}
            onValueChange={setSearchTerm}
            actions={
              <DropdownRoot
                dropdownId="marketplace-filter-dropdown"
                type="panel"
              >
                <SettingsSearchFilterTrigger
                  ariaLabel={t`Filter applications`}
                />
                <DropdownContent
                  side="bottom"
                  align="end"
                  sideOffset={8}
                  alignOffset={0}
                >
                  <Dropdown.Section>
                    <SettingsRow
                      startElement={<IconEyeOff />}
                      onCheckedChange={() => setShowUnlisted(!showUnlisted)}
                      checked={showUnlisted}
                    >{t`Show unlisted apps`}</SettingsRow>
                  </Dropdown.Section>
                </DropdownContent>
              </DropdownRoot>
            }
          />
        </StyledSearchInputContainer>

        {isEmpty && (
          <SettingsEmptyPlaceholder padding="4">
            <StyledEmptyState role="status">
              {getEmptyStateMessage()}
              {showUnlistedHint && (
                <Button
                  variant="link"
                  color="accent"
                  size="sm"
                  type="button"
                  onClick={() => setShowUnlisted(true)}
                >
                  {t`Show all applications`}
                </Button>
              )}
            </StyledEmptyState>
          </SettingsEmptyPlaceholder>
        )}

        {hasSearchTerm && listedApplications.length > 0 && (
          <SettingsAvailableApplicationCards
            applications={listedApplications}
          />
        )}
      </Section.Root>

      {!hasSearchTerm &&
        groupMarketplaceAppsByCategory(listedApplications).map(
          ({ category, marketplaceApps: categoryApplications }) => (
            <Section.Root key={category}>
              <Section.Header
                title={t(APPLICATION_CATEGORY_SECTIONS[category].title)}
                description={t(
                  APPLICATION_CATEGORY_SECTIONS[category].description,
                )}
              />
              <SettingsAvailableApplicationCards
                applications={categoryApplications}
              />
            </Section.Root>
          ),
        )}

      {showUnlisted && unlistedApplications.length > 0 && (
        <Section.Root>
          <StyledUnlistedContainer>
            <InlineBanner status="warning">{t`Applications below have not been reviewed by Twenty. Use at your own risk.`}</InlineBanner>
            <SettingsAvailableApplicationCards
              applications={unlistedApplications}
            />
          </StyledUnlistedContainer>
        </Section.Root>
      )}
    </>
  );
};
