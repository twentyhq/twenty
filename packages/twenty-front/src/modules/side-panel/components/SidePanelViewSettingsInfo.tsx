import { css } from '@linaria/core';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { findById, isDefined } from 'twenty-shared/utils';
import { Icon } from 'twenty-ui/icon/provider';
import { useTheme } from 'twenty-ui/theme';

import { useUpdateSidePanelPageInfo } from '@/side-panel/hooks/useUpdateSidePanelPageInfo';
import { sidePanelShouldFocusTitleInputComponentState } from '@/side-panel/states/sidePanelShouldFocusTitleInputComponentState';
import { IconPicker } from '@/ui/input/components/IconPicker';
import { TitleInput } from '@/ui/input/components/TitleInput';
import { HeaderIdentifier } from '@/ui/layout/page/components/HeaderIdentifier';
import { useAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useGetViewKind } from '@/views/hooks/useGetViewKind';
import { viewsSelector } from '@/views/states/selectors/viewsSelector';
import { ViewKey } from '@/views/types/ViewKey';
import { useUpdateViewDraft } from '@/views/view-draft/hooks/useUpdateViewDraft';
import { viewDraftsState } from '@/views/view-draft/states/viewDraftsState';
import { viewSettingsPageComponentState } from '@/views/view-settings/states/viewSettingsPageComponentState';

const StyledIconButton = styled.div`
  cursor: pointer;
  display: flex;
  line-height: 0;
`;

const iconPickerContainer = css`
  display: flex;
  line-height: 0;
`;

type SidePanelViewSettingsInfoProps = {
  sidePanelPageInstanceId: string;
};

export const SidePanelViewSettingsInfo = ({
  sidePanelPageInstanceId,
}: SidePanelViewSettingsInfoProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const viewSettingsPage = useAtomComponentStateValue(
    viewSettingsPageComponentState,
    sidePanelPageInstanceId,
  );
  const [sidePanelShouldFocusTitleInput, setSidePanelShouldFocusTitleInput] =
    useAtomComponentState(
      sidePanelShouldFocusTitleInputComponentState,
      sidePanelPageInstanceId,
    );
  const views = useAtomStateValue(viewsSelector);
  const viewDrafts = useAtomStateValue(viewDraftsState);
  const { getViewKind } = useGetViewKind();
  const { setViewDraftSettings } = useUpdateViewDraft();
  const { updateSidePanelPageInfo } = useUpdateSidePanelPageInfo();
  const [nameBeforeEdit, setNameBeforeEdit] = useState<string | null>(null);

  const view = views.find(findById(viewSettingsPage?.viewId ?? ''));

  if (!isDefined(view)) {
    return null;
  }

  const kind = getViewKind(view);
  const kindLabel =
    kind === 'private'
      ? t`Private view`
      : kind === 'app'
        ? t`App view`
        : t`Workspace view`;
  const isDefaultView = view.key === ViewKey.INDEX;
  const name = viewDrafts[view.id]?.settings.name ?? view.name;

  const setName = (editedName: string) =>
    setViewDraftSettings({
      viewId: view.id,
      settings: { name: editedName },
    });

  const handleNameChange = (editedName: string) => {
    setNameBeforeEdit((previousName) => previousName ?? name);
    setName(editedName);
  };

  const handleEditEnd = () => {
    setNameBeforeEdit(null);
    updateSidePanelPageInfo({ pageTitle: view.name });
  };

  const handleEscape = () => {
    if (isDefined(nameBeforeEdit)) {
      setName(nameBeforeEdit);
    }

    setNameBeforeEdit(null);
  };

  const viewIcon = <Icon name={view.icon} size={theme.icon.size.md} />;

  return (
    <HeaderIdentifier
      icon={
        isDefaultView ? (
          viewIcon
        ) : (
          <IconPicker
            dropdownId={`view-settings-icon-picker-${sidePanelPageInstanceId}`}
            selectedIconKey={view.icon}
            onChange={({ iconKey }) =>
              setViewDraftSettings({
                viewId: view.id,
                settings: { icon: iconKey },
              })
            }
            className={iconPickerContainer}
            clickableComponent={
              <StyledIconButton aria-label={t`Choose icon`}>
                {viewIcon}
              </StyledIconButton>
            }
          />
        )
      }
      title={
        <TitleInput
          instanceId={`view-settings-name-${sidePanelPageInstanceId}`}
          disabled={isDefaultView}
          sizeVariant="sm"
          value={name}
          placeholder={t`View name`}
          onChange={handleNameChange}
          onEnter={handleEditEnd}
          onEscape={handleEscape}
          onClickOutside={handleEditEnd}
          shouldKeepOutsideClick
          onTab={handleEditEnd}
          onShiftTab={handleEditEnd}
          shouldFocus={sidePanelShouldFocusTitleInput}
          onFocus={() => setSidePanelShouldFocusTitleInput(false)}
        />
      }
      label={kindLabel}
    />
  );
};
