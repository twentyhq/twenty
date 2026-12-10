import { useLingui } from '@lingui/react/macro';
import { styled } from '@linaria/react';
import { doNotTranslate } from 'twenty-shared/i18n';
import { getLogoUrlFromDomainName } from 'twenty-shared/utils';
import {
  IconBuildingSkyscraper,
  IconLink,
  IconPlus,
  IconUserCircle,
} from 'twenty-ui/icon';
import { Avatar, Chip } from 'twenty-ui/primitives/data-display';
import { Button, Checkbox } from 'twenty-ui/primitives/input';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { DEFAULT_WORKSPACE_LOGO } from '@/ui/navigation/navigation-drawer/constants/DefaultWorkspaceLogo';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { getWorkspaceAvatarColorSeed } from '@/workspace/utils/getWorkspaceAvatarColorSeed';
import { SETTINGS_COVER_HEIGHT } from '@/settings/constants/SettingsCoverHeight';
import { WORKSPACE_COVER_HALFTONE_TOP_OFFSET } from '@/settings/workspace/constants/WorkspaceCoverHalftoneTopOffset';
import WorkspaceCoverHalftone from '@/settings/workspace/assets/workspace-cover-halftone.svg';
import { StyledSettingsPreviewTableWindow } from '@/settings/components/preview-table/StyledSettingsPreviewTableWindow';
import { StyledSettingsPreviewTableBody } from '@/settings/components/preview-table/StyledSettingsPreviewTableBody';
import { StyledSettingsPreviewTablePageBar } from '@/settings/components/preview-table/StyledSettingsPreviewTablePageBar';
import { StyledSettingsPreviewTablePageTitle } from '@/settings/components/preview-table/StyledSettingsPreviewTablePageTitle';
import { StyledSettingsPreviewTableRow } from '@/settings/components/preview-table/StyledSettingsPreviewTableRow';
import { StyledSettingsPreviewTableCell } from '@/settings/components/preview-table/StyledSettingsPreviewTableCell';
import { getAbsoluteImageUrl } from '~/utils/image/getAbsoluteImageUrl';

const PREVIEW_ROWS = [
  {
    company: doNotTranslate('Anthropic'),
    domain: doNotTranslate('anthropic.com'),
    owner: doNotTranslate('Tim Apple'),
    isSelected: true,
  },
  {
    company: doNotTranslate('OpenAI'),
    domain: doNotTranslate('openai.com'),
    owner: doNotTranslate('Phil Schiler'),
    isSelected: false,
  },
  {
    company: doNotTranslate('Google'),
    domain: doNotTranslate('google.com'),
    owner: doNotTranslate('Jony Ive'),
    isSelected: false,
  },
  {
    company: doNotTranslate('Stripe'),
    domain: doNotTranslate('stripe.com'),
    owner: doNotTranslate('Tim Apple'),
    isSelected: false,
  },
  {
    company: doNotTranslate('Figma'),
    domain: doNotTranslate('figma.com'),
    owner: doNotTranslate('Phil Schiler'),
    isSelected: false,
  },
  {
    company: doNotTranslate('Notion'),
    domain: doNotTranslate('notion.so'),
    owner: doNotTranslate('Jony Ive'),
    isSelected: false,
  },
  {
    company: doNotTranslate('Linear'),
    domain: doNotTranslate('linear.app'),
    owner: doNotTranslate('Tim Apple'),
    isSelected: false,
  },
  {
    company: doNotTranslate('Vercel'),
    domain: doNotTranslate('vercel.com'),
    owner: doNotTranslate('Phil Schiler'),
    isSelected: false,
  },
  {
    company: doNotTranslate('Airbnb'),
    domain: doNotTranslate('airbnb.com'),
    owner: doNotTranslate('Jony Ive'),
    isSelected: false,
  },
];

const StyledFrame = styled.div`
  background: ${themeCssVariables.background.secondary};
  box-sizing: border-box;
  display: flex;
  height: ${SETTINGS_COVER_HEIGHT}px;
  overflow: hidden;
  padding-inline: ${themeCssVariables.spacing[6]};
  padding-top: ${themeCssVariables.spacing[6]};
  position: relative;
`;

const StyledHalftone = styled.div`
  aspect-ratio: 692 / 448;
  background: ${themeCssVariables.background.tertiary};
  inset-inline: 0;
  mask-size: 100% 100%;
  position: absolute;
  top: 0;
  translate: 0 ${WORKSPACE_COVER_HALFTONE_TOP_OFFSET};
`;

export const WorkspaceAccentColorPreview = () => {
  const { t } = useLingui();
  const theme = useTheme();
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);

  return (
    <StyledFrame aria-hidden inert>
      <StyledHalftone style={{ maskImage: `url(${WorkspaceCoverHalftone})` }} />
      <StyledSettingsPreviewTableWindow>
        <StyledSettingsPreviewTablePageBar>
          <StyledSettingsPreviewTablePageTitle>
            <Avatar
              name={currentWorkspace?.displayName || ''}
              colorSeed={getWorkspaceAvatarColorSeed(
                currentWorkspace?.displayName,
              )}
              src={getAbsoluteImageUrl(
                currentWorkspace?.logo ?? DEFAULT_WORKSPACE_LOGO,
              )}
            />
            {currentWorkspace?.displayName}
          </StyledSettingsPreviewTablePageTitle>
          <Button
            size="sm"
            variant="solid"
            color="accent"
            startIcon={<IconPlus />}
            tabIndex={-1}
          >
            {t`Create`}
          </Button>
        </StyledSettingsPreviewTablePageBar>
        <StyledSettingsPreviewTableRow isSelected={false} columnCount={3}>
          <StyledSettingsPreviewTableCell>
            <Checkbox size="sm" indeterminate readOnly tabIndex={-1} />
          </StyledSettingsPreviewTableCell>
          <StyledSettingsPreviewTableCell>
            <IconBuildingSkyscraper size={theme.icon.size.sm} />
            {t`Name`}
          </StyledSettingsPreviewTableCell>
          <StyledSettingsPreviewTableCell>
            <IconLink size={theme.icon.size.sm} />
            {t`Domain`}
          </StyledSettingsPreviewTableCell>
          <StyledSettingsPreviewTableCell>
            <IconUserCircle size={theme.icon.size.sm} />
            {t`Account Owner`}
          </StyledSettingsPreviewTableCell>
        </StyledSettingsPreviewTableRow>
        <StyledSettingsPreviewTableBody>
          {PREVIEW_ROWS.map(({ company, domain, owner, isSelected }) => (
            <StyledSettingsPreviewTableRow
              key={company}
              isSelected={isSelected}
              columnCount={3}
            >
              <StyledSettingsPreviewTableCell>
                <Checkbox
                  size="sm"
                  checked={isSelected}
                  readOnly
                  tabIndex={-1}
                />
              </StyledSettingsPreviewTableCell>
              <StyledSettingsPreviewTableCell>
                <Chip
                  variant="soft"
                  startElement={
                    <Avatar
                      src={getLogoUrlFromDomainName(domain)}
                      name={company}
                      colorSeed={company}
                      size="sm"
                      shape="square"
                    />
                  }
                >
                  {company}
                </Chip>
              </StyledSettingsPreviewTableCell>
              <StyledSettingsPreviewTableCell>
                <Chip variant="outline" shape="round">
                  {domain}
                </Chip>
              </StyledSettingsPreviewTableCell>
              <StyledSettingsPreviewTableCell>
                <Chip
                  variant="plain"
                  startElement={
                    <Avatar
                      name={owner}
                      colorSeed={owner}
                      size="sm"
                      shape="circle"
                    />
                  }
                >
                  {owner}
                </Chip>
              </StyledSettingsPreviewTableCell>
            </StyledSettingsPreviewTableRow>
          ))}
        </StyledSettingsPreviewTableBody>
      </StyledSettingsPreviewTableWindow>
    </StyledFrame>
  );
};
