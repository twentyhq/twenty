import { useQuery } from '@apollo/client/react';
import { useLingui } from '@lingui/react/macro';
import { type Editor } from '@tiptap/react';
import { useState } from 'react';
import { SettingsPath } from 'twenty-shared/types';

import { AiChatAddMenuReferencesPage } from '@/ai-chat/composer/components/AiChatAddMenuReferencesPage';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { DEFAULT_SKILL_ICON } from '@/skill-suggestion/constants/DefaultSkillIcon';
import { getSkillSuggestionItems } from '@/skill-suggestion/utils/getSkillSuggestionItems';
import { getSkillTagContent } from '@/skill-suggestion/utils/getSkillTagContent';
import {
  FindManySkillsForSuggestionDocument,
  PermissionFlagType,
} from '~/generated-metadata/graphql';
import { useNavigateSettings } from '~/hooks/useNavigateSettings';

type AiChatAddMenuSkillsPageProps = {
  editor: Editor | null;
};

export const AiChatAddMenuSkillsPage = ({
  editor,
}: AiChatAddMenuSkillsPageProps) => {
  const { t } = useLingui();
  const navigateSettings = useNavigateSettings();
  const hasAiSettingsPermission = useHasPermissionFlag(
    PermissionFlagType.AI_SETTINGS,
  );
  const [search, setSearch] = useState('');
  const { data, loading } = useQuery(FindManySkillsForSuggestionDocument, {
    fetchPolicy: 'cache-and-network',
  });

  const items = getSkillSuggestionItems({
    skills: data?.skills ?? [],
    query: search,
  }).map((skill) => ({
    id: skill.id,
    icon: skill.icon ?? DEFAULT_SKILL_ICON,
    label: skill.label,
    name: `/${skill.name}`,
    description: skill.description,
    tagContent: getSkillTagContent(skill),
  }));

  return (
    <AiChatAddMenuReferencesPage
      editor={editor}
      title={t`Skills`}
      searchLabel={t`Search skills`}
      loadingLabel={t`Loading skills`}
      emptyLabel={t`No skills found`}
      createLabel={t`New skill`}
      search={search}
      onSearchChange={setSearch}
      items={items}
      loading={loading}
      onCreate={
        hasAiSettingsPermission
          ? () => navigateSettings(SettingsPath.AiNewSkill)
          : undefined
      }
    />
  );
};
