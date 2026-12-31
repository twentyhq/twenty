import { useLingui } from '@lingui/react/macro';
import { type Editor } from '@tiptap/react';
import { useState } from 'react';

import { useGetToolIndex } from '@/ai/hooks/useGetToolIndex';
import { AiChatAddMenuReferencesPage } from '@/ai-chat/composer/components/AiChatAddMenuReferencesPage';
import { NEW_TOOL_LOGIC_FUNCTION_INPUT } from '@/object-core/logic-functions/constants/NewToolLogicFunctionInput';
import { useCreateCoreLogicFunction } from '@/object-core/logic-functions/hooks/useCreateCoreLogicFunction';
import { DEFAULT_TOOL_ICON } from '@/tool-reference/constants/DefaultToolIcon';
import { getToolReferenceItems } from '@/tool-reference/utils/getToolReferenceItems';
import { getToolTagContent } from '@/tool-reference/utils/getToolTagContent';

type AiChatAddMenuToolsPageProps = {
  editor: Editor | null;
};

export const AiChatAddMenuToolsPage = ({
  editor,
}: AiChatAddMenuToolsPageProps) => {
  const { t } = useLingui();
  const [search, setSearch] = useState('');
  const { toolIndex, loading } = useGetToolIndex({ isRefreshedOnMount: true });
  const { createCoreLogicFunction, canCreateCoreLogicFunction } =
    useCreateCoreLogicFunction(NEW_TOOL_LOGIC_FUNCTION_INPUT);

  const items = getToolReferenceItems({ toolIndex, query: search }).map(
    (tool) => ({
      id: tool.name,
      icon: tool.icon ?? DEFAULT_TOOL_ICON,
      label: tool.label,
      name: tool.name,
      description: tool.description,
      tagContent: getToolTagContent(tool),
    }),
  );

  return (
    <AiChatAddMenuReferencesPage
      editor={editor}
      title={t`Tools`}
      searchLabel={t`Search tools`}
      loadingLabel={t`Loading tools`}
      emptyLabel={t`No tools found`}
      createLabel={t`New tool`}
      search={search}
      onSearchChange={setSearch}
      items={items}
      loading={loading}
      onCreate={
        canCreateCoreLogicFunction ? createCoreLogicFunction : undefined
      }
    />
  );
};
