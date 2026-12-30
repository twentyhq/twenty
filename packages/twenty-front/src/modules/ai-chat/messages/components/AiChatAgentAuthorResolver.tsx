import { useQuery } from '@apollo/client/react';
import { useLingui } from '@lingui/react/macro';
import { type ReactNode } from 'react';

import { ToastOnQueryErrorEffect } from '@/apollo/components/ToastOnQueryErrorEffect';
import { type AiChatMessageAuthor } from '@/ai-chat/messages/types/AiChatMessageAuthor';
import { getAiChatAgentAuthor } from '@/ai-chat/messages/utils/getAiChatAgentAuthor';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import {
  FindChatMessageAgentDocument,
  PermissionFlagType,
} from '~/generated-metadata/graphql';
import { isGraphqlErrorOfType } from '~/utils/is-graphql-error-of-type.util';

const AGENT_DETAILS_ERROR_TOAST_DEDUPE_KEY = 'agent-details-query-error';

type AiChatAgentAuthorResolverProps = {
  agentId: string;
  children: (author: AiChatMessageAuthor) => ReactNode;
};

export const AiChatAgentAuthorResolver = ({
  agentId,
  children,
}: AiChatAgentAuthorResolverProps) => {
  const { t } = useLingui();
  const canReadAgents = useHasPermissionFlag(PermissionFlagType.AGENT_READ);
  const { data, error } = useQuery(FindChatMessageAgentDocument, {
    variables: { id: agentId },
    skip: !canReadAgents,
    fetchPolicy: 'cache-first',
  });
  const isAgentUnavailable =
    isGraphqlErrorOfType(error, 'NOT_FOUND') ||
    isGraphqlErrorOfType(error, 'FORBIDDEN');
  const unexpectedError = isAgentUnavailable ? undefined : error;

  return (
    <>
      <ToastOnQueryErrorEffect
        error={unexpectedError}
        message={t`Failed to load agent details.`}
        dedupeKey={AGENT_DETAILS_ERROR_TOAST_DEDUPE_KEY}
      />
      {children({
        ...getAiChatAgentAuthor({
          agentId,
          agentName: data?.findOneAgent.label,
        }),
        avatarShape: data?.findOneAgent.avatarShape,
        avatarFace: data?.findOneAgent.avatarFace,
        avatarColor: data?.findOneAgent.avatarColor,
      })}
    </>
  );
};
