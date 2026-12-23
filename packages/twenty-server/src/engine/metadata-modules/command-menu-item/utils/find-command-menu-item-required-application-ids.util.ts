import { assertUnreachable, isDefined } from 'twenty-shared/utils';

import { type CommandMenuItemDTO } from 'src/engine/metadata-modules/command-menu-item/dtos/command-menu-item.dto';
import { EngineComponentKey } from 'src/engine/metadata-modules/command-menu-item/enums/engine-component-key.enum';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatFrontComponentMaps } from 'src/engine/metadata-modules/flat-front-component/types/flat-front-component-maps.type';

// the applications whose code the item runs, whoever owns the item; workflows check their app steps when they run
export const findCommandMenuItemRequiredApplicationIds = ({
  commandMenuItem: { engineComponentKey, frontComponentId },
  flatFrontComponentMaps,
}: {
  commandMenuItem: Pick<
    CommandMenuItemDTO,
    'engineComponentKey' | 'frontComponentId'
  >;
  flatFrontComponentMaps: FlatFrontComponentMaps;
}): string[] => {
  switch (engineComponentKey) {
    case EngineComponentKey.FRONT_COMPONENT_RENDERER: {
      const frontComponent = findFlatEntityByIdInFlatEntityMaps({
        flatEntityId: frontComponentId,
        flatEntityMaps: flatFrontComponentMaps,
      });

      return isDefined(frontComponent) ? [frontComponent.applicationId] : [];
    }
    case EngineComponentKey.NAVIGATE_TO_NEXT_RECORD:
    case EngineComponentKey.NAVIGATE_TO_PREVIOUS_RECORD:
    case EngineComponentKey.CREATE_NEW_RECORD:
    case EngineComponentKey.DELETE_RECORDS:
    case EngineComponentKey.RESTORE_RECORDS:
    case EngineComponentKey.DESTROY_RECORDS:
    case EngineComponentKey.ADD_TO_FAVORITES:
    case EngineComponentKey.REMOVE_FROM_FAVORITES:
    case EngineComponentKey.EXPORT_RECORDS:
    case EngineComponentKey.UPDATE_MULTIPLE_RECORDS:
    case EngineComponentKey.MERGE_MULTIPLE_RECORDS:
    case EngineComponentKey.MERGE_WITH_RECORD:
    case EngineComponentKey.IMPORT_RECORDS:
    case EngineComponentKey.EXPORT_VIEW:
    case EngineComponentKey.SEE_DELETED_RECORDS:
    case EngineComponentKey.CREATE_NEW_VIEW:
    case EngineComponentKey.HIDE_DELETED_RECORDS:
    case EngineComponentKey.EDIT_RECORD_PAGE_LAYOUT:
    case EngineComponentKey.EDIT_DASHBOARD_LAYOUT:
    case EngineComponentKey.SAVE_DASHBOARD_LAYOUT:
    case EngineComponentKey.CANCEL_DASHBOARD_LAYOUT:
    case EngineComponentKey.DUPLICATE_DASHBOARD:
    case EngineComponentKey.DUPLICATE_MESSAGE_LIST:
    case EngineComponentKey.ADD_TO_MESSAGE_LIST:
    case EngineComponentKey.ADD_VIEW_TO_MESSAGE_LIST:
    case EngineComponentKey.ACTIVATE_WORKFLOW:
    case EngineComponentKey.DEACTIVATE_WORKFLOW:
    case EngineComponentKey.DISCARD_DRAFT_WORKFLOW:
    case EngineComponentKey.TEST_WORKFLOW:
    case EngineComponentKey.SEE_ACTIVE_VERSION_WORKFLOW:
    case EngineComponentKey.SEE_RUNS_WORKFLOW:
    case EngineComponentKey.SEE_VERSIONS_WORKFLOW:
    case EngineComponentKey.ADD_NODE_WORKFLOW:
    case EngineComponentKey.TIDY_UP_WORKFLOW:
    case EngineComponentKey.DUPLICATE_WORKFLOW:
    case EngineComponentKey.TOGGLE_WORKFLOW_VISIBILITY:
    case EngineComponentKey.SEE_WORKFLOW_WORKFLOW_RUN:
    case EngineComponentKey.STOP_WORKFLOW_RUN:
    case EngineComponentKey.RETRY_WORKFLOW_RUN:
    case EngineComponentKey.SEE_RUNS_WORKFLOW_VERSION:
    case EngineComponentKey.SEE_WORKFLOW_WORKFLOW_VERSION:
    case EngineComponentKey.USE_AS_DRAFT_WORKFLOW_VERSION:
    case EngineComponentKey.SEE_VERSIONS_WORKFLOW_VERSION:
    case EngineComponentKey.SEARCH_RECORDS:
    case EngineComponentKey.SEARCH_RECORDS_FALLBACK:
    case EngineComponentKey.ASK_AI:
    case EngineComponentKey.VIEW_PREVIOUS_AI_CHATS:
    case EngineComponentKey.NEW_AI_CHAT:
    case EngineComponentKey.SHARE_RECORD:
    case EngineComponentKey.MARK_AI_CHAT_AS_READ:
    case EngineComponentKey.MARK_AI_CHAT_AS_UNREAD:
    case EngineComponentKey.MARK_AI_CHAT_AS_DONE:
    case EngineComponentKey.REOPEN_AI_CHAT:
    case EngineComponentKey.SNOOZE_AI_CHAT:
    case EngineComponentKey.SUBSCRIBE_TO_AI_CHAT:
    case EngineComponentKey.UNSUBSCRIBE_FROM_AI_CHAT:
    case EngineComponentKey.ASSIGN_AI_CHAT:
    case EngineComponentKey.MANAGE_AI_CHAT_PARTICIPANTS:
    case EngineComponentKey.MOVE_AI_CHAT_TO_CHANNEL:
    case EngineComponentKey.LINK_AI_CHAT_TO_RECORDS:
    case EngineComponentKey.NAVIGATION:
    case EngineComponentKey.TRIGGER_WORKFLOW_VERSION:
    case EngineComponentKey.REPLY_TO_EMAIL_THREAD:
    case EngineComponentKey.COMPOSE_EMAIL:
    case EngineComponentKey.COMPOSE_CAMPAIGN:
    case EngineComponentKey.SEND_MESSAGE_CAMPAIGN:
    case EngineComponentKey.SEND_MESSAGE_CAMPAIGN_TEST:
    case EngineComponentKey.CANCEL_MESSAGE_CAMPAIGN:
    case EngineComponentKey.DUPLICATE_MESSAGE_CAMPAIGN:
    case EngineComponentKey.EMAIL_BLOCK_SETTINGS:
    case EngineComponentKey.EMAIL_PAGE_STYLE:
    case EngineComponentKey.GO_TO_PEOPLE:
    case EngineComponentKey.GO_TO_COMPANIES:
    case EngineComponentKey.GO_TO_DASHBOARDS:
    case EngineComponentKey.GO_TO_OPPORTUNITIES:
    case EngineComponentKey.GO_TO_SETTINGS:
    case EngineComponentKey.GO_TO_TASKS:
    case EngineComponentKey.GO_TO_NOTES:
    case EngineComponentKey.GO_TO_WORKFLOWS:
    case EngineComponentKey.GO_TO_RUNS:
    case EngineComponentKey.DELETE_SINGLE_RECORD:
    case EngineComponentKey.DELETE_MULTIPLE_RECORDS:
    case EngineComponentKey.RESTORE_SINGLE_RECORD:
    case EngineComponentKey.RESTORE_MULTIPLE_RECORDS:
    case EngineComponentKey.DESTROY_SINGLE_RECORD:
    case EngineComponentKey.DESTROY_MULTIPLE_RECORDS:
      return [];
    default:
      return assertUnreachable(engineComponentKey);
  }
};
