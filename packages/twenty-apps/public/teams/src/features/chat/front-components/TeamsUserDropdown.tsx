import { isNonEmptyString } from '@sniptt/guards';
import { useState } from 'react';
import { useTranslate } from 'twenty-sdk/front-component';
import { isDefined } from 'twenty-sdk/utils';
import { Avatar } from 'twenty-ui/primitives/data-display';

import { SearchPickerDropdown } from 'src/features/chat/front-components/SearchPickerDropdown';
import { SearchPickerOptions } from 'src/features/chat/front-components/SearchPickerOptions';
import { useTeamsUserSearch } from 'src/features/chat/front-components/hooks/use-teams-user-search';
import { type TeamsUserSearchOption } from 'src/features/chat/logic-functions/types/teams-user-search-option.type';

const getTeamsUserName = (teamsUser: TeamsUserSearchOption): string =>
  isNonEmptyString(teamsUser.displayName)
    ? teamsUser.displayName
    : teamsUser.teamsUserAadObjectId;

const renderTeamsUserAvatar = (teamsUser: TeamsUserSearchOption) => (
  <Avatar
    name={getTeamsUserName(teamsUser)}
    colorSeed={teamsUser.teamsUserAadObjectId}
    shape="circle"
    size="sm"
  />
);

type TeamsUserOptionsProps = {
  selectedTeamsUserAadObjectId: string | undefined;
  onSelect: (teamsUser: TeamsUserSearchOption) => void;
};

const TeamsUserOptions = ({
  selectedTeamsUserAadObjectId,
  onSelect,
}: TeamsUserOptionsProps) => {
  const { t } = useTranslate();
  const [searchTerm, setSearchTerm] = useState('');
  const { options, isSearching, searchErrorMessage } =
    useTeamsUserSearch(searchTerm);

  const getEmptyText = () => {
    if (isDefined(searchErrorMessage)) {
      return searchErrorMessage;
    }

    return isNonEmptyString(searchTerm.trim())
      ? t('No matching Teams users found.')
      : t('Type a name or email to search Teams.');
  };

  return (
    <SearchPickerOptions
      ariaLabel={t('Teams users')}
      searchPlaceholder={t('Search Teams by name or email')}
      searchTerm={searchTerm}
      onSearchTermChange={setSearchTerm}
      options={options}
      isSearching={isSearching}
      emptyText={getEmptyText()}
      selectedKey={selectedTeamsUserAadObjectId}
      getOptionKey={(teamsUser) => teamsUser.teamsUserAadObjectId}
      getOptionLabel={getTeamsUserName}
      getOptionDescription={(teamsUser) => teamsUser.email}
      renderOptionStartIcon={renderTeamsUserAvatar}
      onSelect={onSelect}
    />
  );
};

type TeamsUserDropdownProps = {
  selectedTeamsUser: TeamsUserSearchOption | null;
  onSelect: (teamsUser: TeamsUserSearchOption) => void;
  disabled?: boolean;
};

export const TeamsUserDropdown = ({
  selectedTeamsUser,
  onSelect,
  disabled,
}: TeamsUserDropdownProps) => {
  const { t } = useTranslate();

  return (
    <SearchPickerDropdown
      label={
        isDefined(selectedTeamsUser)
          ? getTeamsUserName(selectedTeamsUser)
          : t('Select Teams user')
      }
      startIcon={
        isDefined(selectedTeamsUser)
          ? renderTeamsUserAvatar(selectedTeamsUser)
          : undefined
      }
      ariaLabel={t('Select the Teams user')}
      disabled={disabled}
    >
      {(closeDropdown) => (
        <TeamsUserOptions
          selectedTeamsUserAadObjectId={selectedTeamsUser?.teamsUserAadObjectId}
          onSelect={(teamsUser) => {
            closeDropdown();
            onSelect(teamsUser);
          }}
        />
      )}
    </SearchPickerDropdown>
  );
};
