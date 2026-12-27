import { plural, t } from '@lingui/core/macro';

import { ROLE_APPLICATION_CONTENT_TYPES } from '@/settings/roles/role-permissions/applications/constants/RoleApplicationContentTypes';
import { formatDisplayList } from '~/utils/format/formatDisplayList';

type RoleApplicationContentType =
  (typeof ROLE_APPLICATION_CONTENT_TYPES)[number];

const getCountLabel = ({
  contentType,
  count,
}: {
  contentType: RoleApplicationContentType;
  count: number;
}) => {
  switch (contentType) {
    case 'logicFunctions':
      return plural(count, {
        one: '# logic function',
        other: '# logic functions',
      });
    case 'agents':
      return plural(count, { one: '# agent', other: '# agents' });
    case 'skills':
      return plural(count, { one: '# skill', other: '# skills' });
    case 'mcpServers':
      return plural(count, { one: '# MCP server', other: '# MCP servers' });
  }
};

export const getRoleApplicationContentDescription = ({
  applicationName,
  content,
}: {
  applicationName: string;
  content: Record<RoleApplicationContentType, unknown[]>;
}) => {
  const countLabels = ROLE_APPLICATION_CONTENT_TYPES.filter(
    (contentType) => content[contentType].length > 0,
  ).map((contentType) =>
    getCountLabel({ contentType, count: content[contentType].length }),
  );

  if (countLabels.length === 0) {
    return t`${applicationName} adds no logic functions, agents, skills or MCP servers`;
  }

  const countList = formatDisplayList(countLabels);

  return t`${applicationName} adds ${countList}`;
};
