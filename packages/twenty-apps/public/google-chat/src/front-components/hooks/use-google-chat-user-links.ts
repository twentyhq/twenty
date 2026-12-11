import { isNonEmptyString } from '@sniptt/guards';
import { useEffect, useState } from 'react';
import { RestApiClient } from 'twenty-client-sdk/rest';
import { isDefined } from 'twenty-sdk/utils';

import { type GoogleChatUserLinkRecord } from 'src/front-components/types/google-chat-user-link-record.type';
import { fetchCurrentWorkspaceMemberId } from 'src/front-components/utils/fetch-current-workspace-member-id';
import { GOOGLE_CHAT_USER_LINKS_PAGE_SIZE } from 'src/logic-functions/constants/google-chat-user-links-page-size';
import { currentUserHasRolesPermission } from 'src/logic-functions/utils/current-user-has-roles-permission';

type GoogleChatUserLinksResponse = {
  data?: {
    googleChatUserLinks?: {
      id?: string | null;
      name?: string | null;
      email?: string | null;
      workspaceMemberId?: string | null;
      workspaceMember?: {
        name?: { firstName?: string | null; lastName?: string | null } | null;
      } | null;
    }[];
  };
  pageInfo?: { hasNextPage?: boolean; endCursor?: string | null };
};

const fetchGoogleChatUserLinksOrThrow = async (): Promise<
  GoogleChatUserLinkRecord[]
> => {
  const records: GoogleChatUserLinkRecord[] = [];
  let startingAfter: string | undefined;

  do {
    const response = await new RestApiClient().get<GoogleChatUserLinksResponse>(
      '/rest/googleChatUserLinks',
      {
        query: {
          depth: '1',
          limit: String(GOOGLE_CHAT_USER_LINKS_PAGE_SIZE),
          ...(isNonEmptyString(startingAfter) && {
            starting_after: startingAfter,
          }),
        },
      },
    );

    const pageRecords = response.data?.googleChatUserLinks;

    if (!isDefined(pageRecords)) {
      throw new Error('The Google Chat user links response has no records');
    }

    for (const record of pageRecords) {
      if (!isNonEmptyString(record.id)) {
        continue;
      }

      records.push({
        id: record.id,
        name: record.name ?? '',
        email: record.email ?? '',
        workspaceMemberId: record.workspaceMemberId ?? undefined,
        workspaceMemberName: [
          record.workspaceMember?.name?.firstName,
          record.workspaceMember?.name?.lastName,
        ]
          .filter(isNonEmptyString)
          .join(' '),
      });
    }

    startingAfter = response.pageInfo?.hasNextPage
      ? (response.pageInfo.endCursor ?? undefined)
      : undefined;
  } while (isNonEmptyString(startingAfter));

  return records.sort((left, right) => left.name.localeCompare(right.name));
};

export const useGoogleChatUserLinks = () => {
  const [googleChatUserLinks, setGoogleChatUserLinks] = useState<
    GoogleChatUserLinkRecord[]
  >([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasLoadError, setHasLoadError] = useState(false);
  const [canManageAllLinks, setCanManageAllLinks] = useState(false);
  const [currentWorkspaceMemberId, setCurrentWorkspaceMemberId] = useState<
    string | undefined
  >(undefined);

  useEffect(() => {
    let isCancelled = false;

    Promise.all([
      fetchGoogleChatUserLinksOrThrow(),
      currentUserHasRolesPermission(),
      fetchCurrentWorkspaceMemberId(),
    ])
      .then(([records, hasRolesPermission, workspaceMemberId]) => {
        if (!isCancelled) {
          setGoogleChatUserLinks(records);
          setCanManageAllLinks(hasRolesPermission);
          setCurrentWorkspaceMemberId(workspaceMemberId);
        }
      })
      .catch(() => {
        if (!isCancelled) {
          setHasLoadError(true);
        }
      })
      .finally(() => {
        if (!isCancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, []);

  const dropGoogleChatUserLink = (id: string) => {
    setGoogleChatUserLinks((links) => links.filter((link) => link.id !== id));
  };

  const canRemove = (link: GoogleChatUserLinkRecord): boolean =>
    canManageAllLinks ||
    (isNonEmptyString(currentWorkspaceMemberId) &&
      link.workspaceMemberId === currentWorkspaceMemberId);

  return {
    googleChatUserLinks,
    isLoading,
    hasLoadError,
    canRemove,
    dropGoogleChatUserLink,
  };
};
