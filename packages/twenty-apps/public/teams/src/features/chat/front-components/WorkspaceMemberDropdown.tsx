import { useState } from 'react';
import { useTranslate } from 'twenty-sdk/front-component';
import { isDefined } from 'twenty-sdk/utils';
import { Avatar } from 'twenty-ui/primitives/data-display';

import { SearchPickerDropdown } from 'src/features/chat/front-components/SearchPickerDropdown';
import { SearchPickerOptions } from 'src/features/chat/front-components/SearchPickerOptions';
import { useWorkspaceMemberSearch } from 'src/features/chat/front-components/hooks/use-workspace-member-search';
import { type WorkspaceMemberOption } from 'src/features/chat/front-components/types/workspace-member-option.type';
import { getMemberDisplayName } from 'src/features/chat/front-components/utils/get-member-display-name';

const renderMemberAvatar = (member: WorkspaceMemberOption) => (
  <Avatar
    name={getMemberDisplayName(member)}
    colorSeed={member.id}
    shape="circle"
    size="sm"
  />
);

type WorkspaceMemberOptionsProps = {
  selectedMemberId: string | undefined;
  onSelect: (member: WorkspaceMemberOption) => void;
};

const WorkspaceMemberOptions = ({
  selectedMemberId,
  onSelect,
}: WorkspaceMemberOptionsProps) => {
  const { t } = useTranslate();
  const [searchTerm, setSearchTerm] = useState('');
  const { options, isSearching, searchErrorMessage } = useWorkspaceMemberSearch(
    { searchTerm, shouldListWithoutSearchTerm: true },
  );

  return (
    <SearchPickerOptions
      ariaLabel={t('Workspace members')}
      searchPlaceholder={t('Search members')}
      searchTerm={searchTerm}
      onSearchTermChange={setSearchTerm}
      options={options}
      isSearching={isSearching}
      emptyText={searchErrorMessage ?? t('No members found')}
      selectedKey={selectedMemberId}
      getOptionKey={(member) => member.id}
      getOptionLabel={getMemberDisplayName}
      getOptionDescription={(member) => member.userEmail ?? undefined}
      renderOptionStartIcon={renderMemberAvatar}
      onSelect={onSelect}
    />
  );
};

type WorkspaceMemberDropdownProps = {
  selectedMember: WorkspaceMemberOption | null;
  onSelect: (member: WorkspaceMemberOption) => void;
  disabled?: boolean;
};

export const WorkspaceMemberDropdown = ({
  selectedMember,
  onSelect,
  disabled,
}: WorkspaceMemberDropdownProps) => {
  const { t } = useTranslate();

  return (
    <SearchPickerDropdown
      label={
        isDefined(selectedMember)
          ? getMemberDisplayName(selectedMember)
          : t('Select member')
      }
      startIcon={
        isDefined(selectedMember)
          ? renderMemberAvatar(selectedMember)
          : undefined
      }
      ariaLabel={t('Select the workspace member')}
      disabled={disabled}
    >
      {(closeDropdown) => (
        <WorkspaceMemberOptions
          selectedMemberId={selectedMember?.id}
          onSelect={(member) => {
            closeDropdown();
            onSelect(member);
          }}
        />
      )}
    </SearchPickerDropdown>
  );
};
