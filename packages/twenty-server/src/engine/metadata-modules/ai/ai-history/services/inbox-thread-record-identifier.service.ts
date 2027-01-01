import { Injectable } from '@nestjs/common';

import { msg } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import {
  getInboxThreadDisplayLabel,
  InboxThreadConversationType,
} from 'twenty-shared/ai';
import { StandardObjectNameSingular } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { I18nService } from 'src/engine/core-modules/i18n/i18n.service';
import { type InboxThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-thread.workspace-entity';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const SELECT_COLUMNS = [
  'id',
  'title',
  'conversationType',
  'directMessageFirstWorkspaceMemberId',
  'directMessageSecondWorkspaceMemberId',
] as const satisfies readonly (keyof InboxThreadWorkspaceEntity)[];

type InboxThreadIdentifierSource = { id: string } & Partial<
  Pick<InboxThreadWorkspaceEntity, (typeof SELECT_COLUMNS)[number]>
>;

@Injectable()
export class InboxThreadRecordIdentifierService {
  readonly objectNameSingular = StandardObjectNameSingular.InboxThread;
  readonly selectColumns = SELECT_COLUMNS;

  constructor(
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly i18nService: I18nService,
  ) {}

  async resolve({
    workspaceId,
    userWorkspaceId,
    record: thread,
  }: {
    workspaceId: string;
    userWorkspaceId: string | undefined;
    record: InboxThreadIdentifierSource;
  }) {
    if (
      thread.conversationType !== InboxThreadConversationType.DIRECT_MESSAGE &&
      isNonEmptyString(thread.title)
    ) {
      return { id: thread.id, labelIdentifier: thread.title };
    }

    if (!isDefined(userWorkspaceId)) {
      return null;
    }

    const { flatWorkspaceMemberMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatWorkspaceMemberMaps',
      ]);
    const memberId =
      flatWorkspaceMemberMaps.idByUserWorkspaceId[userWorkspaceId];
    const memberIds =
      thread.conversationType === InboxThreadConversationType.DIRECT_MESSAGE
        ? [
            thread.directMessageFirstWorkspaceMemberId,
            thread.directMessageSecondWorkspaceMemberId,
          ]
        : [memberId];
    const members = memberIds
      .filter(isDefined)
      .map((id) => flatWorkspaceMemberMaps.byId[id])
      .filter(isDefined)
      .filter(({ deletedAt }) => !isDefined(deletedAt));
    const viewer = members.find(({ id }) => id === memberId);

    if (!isDefined(viewer)) {
      return null;
    }

    const i18n = this.i18nService.getI18nInstance(viewer.locale);

    return {
      id: thread.id,
      labelIdentifier: getInboxThreadDisplayLabel({
        thread: { ...thread, title: thread.title ?? null },
        currentWorkspaceMemberId: viewer.id,
        workspaceMembers: members,
        formerMemberLabel: i18n._(msg`Former member`),
        fallbackLabel: i18n._(msg`New chat`),
      }),
    };
  }
}
