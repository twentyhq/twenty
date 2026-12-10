import { Injectable } from '@nestjs/common';

import { type ObjectRecordBaseEvent } from 'twenty-shared/database-events';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import {
  type ActorMetadata,
  FieldActorSource,
  type ObjectRecord,
} from 'twenty-shared/types';
import { isNonEmptyString } from '@sniptt/guards';
import { fromArrayToValuesByKeyRecord, isDefined } from 'twenty-shared/utils';
import { In } from 'typeorm';

import { DatabaseEventAction } from 'src/engine/workspace-event-emitter/enums/database-event-action';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { type OrmFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/orm-flat-field-metadata.type';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { WorkspaceEventBatch } from 'src/engine/workspace-event-emitter/types/workspace-event-batch.type';
import { parseEventNameOrThrow } from 'src/engine/workspace-event-emitter/utils/parse-event-name';
import { TimelineActivityRepository } from 'src/modules/timeline/repositories/timeline-activity.repository';
import { TimelineActivityRoutingPlanService } from 'src/modules/timeline/services/timeline-activity-routing-plan.service';
import {
  type ResolvedTimelineActivityType,
  type TimelineActivityTypeResolver,
} from 'src/modules/timeline/utils/resolve-timeline-activity-type.util';
import { TimelineActivityTargetQueryService } from 'src/modules/timeline/services/timeline-activity-target-query.service';
import { type LinkedTimelineActivityDeletion } from 'src/modules/timeline/types/linked-timeline-activity-deletion.type';
import { type ResolvedTimelineActivityTarget } from 'src/modules/timeline/types/resolved-timeline-activity-target.type';
import { type TimelineActivityPayload } from 'src/modules/timeline/types/timeline-activity-payload.type';
import { type TimelineActivityRuleAction } from 'src/modules/timeline/types/timeline-activity-rule-action.type';
import { type TimelineActivityRule } from 'src/modules/timeline/types/timeline-activity-rule.type';
import { buildTimelineActivityActor } from 'src/modules/timeline/utils/build-timeline-activity-actor.util';
import { buildLinkedTimelineActivityHappensAtSyncUpdates } from 'src/modules/timeline/utils/build-linked-timeline-activity-happens-at-sync-updates.util';
import { resolveLinkedRecordCachedName } from 'src/modules/timeline/utils/resolve-linked-record-cached-name.util';
import {
  resolveLinkedTimelineActivityHappensAt,
  resolveTimelineActivityHappensAt,
} from 'src/modules/timeline/utils/resolve-timeline-activity-happens-at.util';
import { WorkspaceMemberWorkspaceEntity } from 'src/modules/workspace-member/standard-objects/workspace-member.workspace-entity';
import { doesObjectRecordEventChangeFields } from 'src/modules/timeline/utils/does-object-record-event-change-fields.util';
import { excludeNonAuditLoggedFieldsFromEvents } from 'src/modules/timeline/utils/exclude-non-audit-logged-fields-from-events.util';
import { resolveTimelineActivityRuleAction } from 'src/modules/timeline/utils/resolve-timeline-activity-rule-action.util';
import { resolveTimelineActivityTypeForRule } from 'src/modules/timeline/utils/resolve-timeline-activity-type-for-rule.util';

type TimelineActivityActorResolver = (
  eventActor: ObjectRecordBaseEvent['actor'],
) => ActorMetadata | undefined;

type BuildPayloadsForRuleArgs = {
  rule: TimelineActivityRule;
  events: ObjectRecordBaseEvent[];
  action: DatabaseEventAction;
  flatFieldMetadataMaps: FlatEntityMaps<OrmFlatFieldMetadata>;
  resolveTimelineActivityType: TimelineActivityTypeResolver;
  resolveActor: TimelineActivityActorResolver;
};

const hasNonEmptyDiff = (
  properties: ObjectRecordBaseEvent['properties'],
): boolean =>
  isDefined(properties.diff) && Object.keys(properties.diff).length > 0;

// The rest of an event payload is the record itself, which the timeline reads live
const keepDiffOnly = (
  properties: ObjectRecordBaseEvent['properties'],
): Pick<ObjectRecordBaseEvent['properties'], 'diff'> =>
  hasNonEmptyDiff(properties) ? { diff: properties.diff } : {};

const resolveEventRecordForRuleAction = ({
  event,
  eventAction,
  ruleAction,
}: {
  event: ObjectRecordBaseEvent;
  eventAction: DatabaseEventAction;
  ruleAction: TimelineActivityRuleAction;
}): ObjectRecord | undefined =>
  (eventAction === 'deleted' || ruleAction === 'unlinked'
    ? (event.properties.before ?? event.properties.after)
    : (event.properties.after ?? event.properties.before)) as
    | ObjectRecord
    | undefined;

const buildLinkedPayload = ({
  rule,
  timelineActivityType,
  target,
  workspaceMemberId,
  actor,
  linkedRecordId,
  linkedRecordCachedName,
  happensAt,
  properties,
}: {
  rule: TimelineActivityRule;
  timelineActivityType: ResolvedTimelineActivityType;
  target: ResolvedTimelineActivityTarget;
  workspaceMemberId: string | undefined;
  actor: ActorMetadata | undefined;
  linkedRecordId: string;
  linkedRecordCachedName: string | undefined;
  happensAt: Date;
  properties: ObjectRecordBaseEvent['properties'];
}): TimelineActivityPayload => ({
  happensAt,
  timelineActivityTypeId: timelineActivityType.id,
  timelineActivityTypeSnapshot: timelineActivityType.snapshot,
  objectSingularName: target.targetObjectNameSingular,
  recordId: target.targetRecordId,
  workspaceMemberId,
  actor,
  linkedRecordId,
  linkedObjectMetadataId: rule.sourceFlatObjectMetadata.id,
  linkedRecordCachedName,
  properties: keepDiffOnly(properties),
});

@Injectable()
export class TimelineActivityService {
  constructor(
    private readonly timelineActivityRepository: TimelineActivityRepository,
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    private readonly timelineActivityRoutingPlanService: TimelineActivityRoutingPlanService,
    private readonly timelineActivityTargetQueryService: TimelineActivityTargetQueryService,
    private readonly workspaceCacheService: WorkspaceCacheService,
  ) {}

  async upsertEvents({
    events,
    name,
    objectMetadata,
    workspaceId,
  }: WorkspaceEventBatch<ObjectRecordBaseEvent>) {
    if (!isDefined(workspaceId)) {
      return;
    }

    const { action } = parseEventNameOrThrow(name);

    const {
      sourceRules,
      junctionRules,
      nonAuditLoggedFieldNames,
      flatFieldMetadataMaps,
      resolveTimelineActivityType,
    } = await this.timelineActivityRoutingPlanService.getRulesForEventBatch({
      workspaceId,
      flatObjectMetadata: objectMetadata,
    });

    if (sourceRules.length === 0 && junctionRules.length === 0) {
      return;
    }

    const callLinkRule =
      objectMetadata.universalIdentifier ===
      STANDARD_OBJECTS.callTarget.universalIdentifier
        ? junctionRules.find(
            (rule) =>
              rule.sourceFlatObjectMetadata.universalIdentifier ===
                STANDARD_OBJECTS.call.universalIdentifier &&
              rule.actions.includes('linked'),
          )
        : undefined;

    if (action === DatabaseEventAction.DESTROYED && !isDefined(callLinkRule)) {
      return;
    }

    const auditLoggedEvents = excludeNonAuditLoggedFieldsFromEvents({
      events,
      nonAuditLoggedFieldNames,
    });

    const resolveActor = await this.buildActorResolver({
      workspaceId,
      events: auditLoggedEvents,
    });

    const payloads = (
      await this.workspaceOrmManager.executeInWorkspaceContext(async () => {
        // After the rule check so batches without rules skip the workspace member query
        const enrichedEvents = await this.enrichEventsWithWorkspaceMemberId({
          events: auditLoggedEvents,
        });

        return Promise.all([
          ...sourceRules.map((rule) =>
            this.buildPayloadsForSourceRule({
              rule,
              events: enrichedEvents,
              action,
              flatFieldMetadataMaps,
              resolveTimelineActivityType,
              resolveActor,
            }),
          ),
          ...junctionRules.map((rule) =>
            this.buildPayloadsForJunctionRule({
              rule,
              events: enrichedEvents,
              action,
              flatFieldMetadataMaps,
              resolveTimelineActivityType,
              resolveActor,
            }),
          ),
        ]);
      }, buildSystemAuthContext(workspaceId))
    ).flat();

    if (action === DatabaseEventAction.UPDATED) {
      await this.timelineActivityRepository.updateLinkedTimelineActivitiesHappensAt(
        {
          workspaceId,
          // Unfiltered on purpose: hiding happensAt from the timeline must not strand linked rows at a stale time
          updates: buildLinkedTimelineActivityHappensAtSyncUpdates({
            rules: sourceRules,
            events,
            resolveTimelineActivityType,
          }),
        },
      );
    }

    const callLinkTypeId = callLinkRule?.timelineActivityType?.id;

    if (
      isDefined(callLinkTypeId) &&
      callLinkRule?.targetShape.kind === 'JUNCTION'
    ) {
      const { targetShape } = callLinkRule;
      const { junctionSourceJoinColumnName } = targetShape;
      const callIds = [
        ...new Set(
          events
            .flatMap(({ properties }) => [
              (properties.before as ObjectRecord | undefined)?.[
                junctionSourceJoinColumnName
              ],
              (properties.after as ObjectRecord | undefined)?.[
                junctionSourceJoinColumnName
              ],
            ])
            .filter(isNonEmptyString),
        ),
      ];

      await this.timelineActivityRepository.reconcileCallTargetTimelineActivities(
        {
          workspaceId,
          callIds,
          callObjectMetadataId: callLinkRule.sourceFlatObjectMetadata.id,
          timelineActivityTypeId: callLinkTypeId,
          targetShape,
          payloads: payloads.filter(
            (payload) => payload.timelineActivityTypeId === callLinkTypeId,
          ),
        },
      );
    }

    const payloadsByObjectSingularName = fromArrayToValuesByKeyRecord({
      array: payloads.filter(
        (payload) => payload.timelineActivityTypeId !== callLinkTypeId,
      ),
      key: 'objectSingularName',
    });

    for (const objectSingularName in payloadsByObjectSingularName) {
      await this.timelineActivityRepository.upsertTimelineActivities({
        objectSingularName,
        workspaceId,
        payloads: payloadsByObjectSingularName[objectSingularName],
      });
    }
  }

  async deleteLinkedTimelineActivities(
    linkedTimelineActivityDeletion: LinkedTimelineActivityDeletion,
  ) {
    await this.timelineActivityRepository.deleteLinkedTimelineActivities(
      linkedTimelineActivityDeletion,
    );
  }

  private ruleMatchesEvent({
    rule,
    ruleAction,
    event,
  }: {
    rule: TimelineActivityRule;
    ruleAction: TimelineActivityRuleAction;
    event: ObjectRecordBaseEvent;
  }): boolean {
    if (!rule.actions.includes(ruleAction)) {
      return false;
    }

    if (ruleAction !== 'updated' || !isDefined(rule.triggerFieldNames)) {
      return true;
    }

    const diff = event.properties.diff;

    if (!isDefined(diff)) {
      return false;
    }

    return rule.triggerFieldNames.some((fieldName) =>
      isDefined((diff as Record<string, unknown>)[fieldName]),
    );
  }

  private async buildPayloadsForSourceRule({
    rule,
    events,
    action,
    flatFieldMetadataMaps,
    resolveTimelineActivityType,
    resolveActor,
  }: BuildPayloadsForRuleArgs): Promise<TimelineActivityPayload[]> {
    const ruleAction = resolveTimelineActivityRuleAction({
      actions: rule.actions,
      targetShape: rule.targetShape,
      eventAction: action,
      eventSource: 'SOURCE',
    });

    if (!isDefined(ruleAction)) {
      return [];
    }

    const timelineActivityType = resolveTimelineActivityTypeForRule({
      rule,
      ruleAction,
      resolveTimelineActivityType,
    });

    if (!isDefined(timelineActivityType)) {
      return [];
    }

    const matchingEvents = events.filter(
      (event) =>
        (rule.targetShape.kind !== 'DIRECT_RELATION' ||
          action !== 'updated' ||
          ruleAction === 'updated' ||
          doesObjectRecordEventChangeFields({
            event,
            fieldNames: rule.targetShape.targetJoinColumns.map(
              ({ joinColumnName }) => joinColumnName,
            ),
          })) &&
        this.ruleMatchesEvent({ rule, ruleAction, event }) &&
        // An update whose whole diff was excluded has nothing left to show
        (ruleAction !== 'updated' || hasNonEmptyDiff(event.properties)),
    );

    if (matchingEvents.length === 0) {
      return [];
    }

    const { nameSingular } = rule.sourceFlatObjectMetadata;

    if (rule.targetShape.kind === 'SELF') {
      return matchingEvents.map((event) => {
        const properties =
          ruleAction === 'updated' ? keepDiffOnly(event.properties) : {};

        return {
          timelineActivityTypeId: timelineActivityType.id,
          timelineActivityTypeSnapshot: timelineActivityType.snapshot,
          happensAt: resolveTimelineActivityHappensAt(event),
          objectSingularName: nameSingular,
          recordId: event.recordId,
          workspaceMemberId: event.workspaceMemberId,
          actor: resolveActor(event.actor),
          properties,
        };
      });
    }

    if (rule.targetShape.kind === 'DIRECT_RELATION') {
      return matchingEvents.flatMap((event) => {
        const record = resolveEventRecordForRuleAction({
          event,
          eventAction: action,
          ruleAction,
        });
        const target =
          this.timelineActivityTargetQueryService.resolveTargetFromRecord({
            rule,
            record,
          });

        if (!isDefined(target)) {
          return [];
        }

        return [
          buildLinkedPayload({
            rule,
            timelineActivityType,
            target,
            workspaceMemberId: event.workspaceMemberId,
            actor: resolveActor(event.actor),
            linkedRecordId: event.recordId,
            linkedRecordCachedName: resolveLinkedRecordCachedName({
              rule,
              record,
              flatFieldMetadataMaps,
            }),
            happensAt: resolveLinkedTimelineActivityHappensAt({
              event,
              ruleAction,
              happensAtFieldName: rule.happensAtFieldName,
              sourceRecord: record,
            }),
            properties: event.properties,
          }),
        ];
      });
    }

    const targetsBySourceRecordId =
      await this.timelineActivityTargetQueryService.resolveTargetsBySourceRecordId(
        {
          rule,
          sourceRecordIds: matchingEvents.map((event) => event.recordId),
        },
      );

    return matchingEvents.flatMap((event) =>
      (targetsBySourceRecordId.get(event.recordId) ?? []).map((target) =>
        buildLinkedPayload({
          rule,
          timelineActivityType,
          target,
          workspaceMemberId: event.workspaceMemberId,
          actor: resolveActor(event.actor),
          linkedRecordId: event.recordId,
          linkedRecordCachedName: resolveLinkedRecordCachedName({
            rule,
            record: event.properties.after as ObjectRecord | undefined,
            flatFieldMetadataMaps,
          }),
          happensAt: resolveLinkedTimelineActivityHappensAt({
            event,
            ruleAction,
            happensAtFieldName: rule.happensAtFieldName,
            sourceRecord: event.properties.after as ObjectRecord | undefined,
          }),
          properties: event.properties,
        }),
      ),
    );
  }

  private async buildPayloadsForJunctionRule({
    rule,
    events,
    action,
    flatFieldMetadataMaps,
    resolveTimelineActivityType,
    resolveActor,
  }: BuildPayloadsForRuleArgs): Promise<TimelineActivityPayload[]> {
    const ruleAction = resolveTimelineActivityRuleAction({
      actions: rule.actions,
      targetShape: rule.targetShape,
      eventAction: action,
      eventSource: 'JUNCTION',
    });

    if (!isDefined(ruleAction) || rule.targetShape.kind !== 'JUNCTION') {
      return [];
    }

    const timelineActivityType = resolveTimelineActivityTypeForRule({
      rule,
      ruleAction,
      resolveTimelineActivityType,
    });

    if (!isDefined(timelineActivityType)) {
      return [];
    }

    const targetShape = rule.targetShape;
    const { junctionSourceJoinColumnName } = targetShape;

    const eventsWithJunctionRecord = events
      .filter(
        (event) =>
          action !== 'updated' ||
          doesObjectRecordEventChangeFields({
            event,
            fieldNames: [
              targetShape.junctionSourceJoinColumnName,
              ...targetShape.targetJoinColumns.map(
                ({ joinColumnName }) => joinColumnName,
              ),
            ],
          }),
      )
      .filter((event) => this.ruleMatchesEvent({ rule, ruleAction, event }))
      .map((event) => {
        const junctionRecord = resolveEventRecordForRuleAction({
          event,
          eventAction: action,
          ruleAction,
        });

        const target =
          this.timelineActivityTargetQueryService.resolveTargetFromRecord({
            rule,
            record: junctionRecord,
          });

        const sourceRecordId = junctionRecord?.[junctionSourceJoinColumnName];

        if (!isDefined(target) || !isNonEmptyString(sourceRecordId)) {
          return undefined;
        }

        return { event, target, sourceRecordId };
      })
      .filter(isDefined);

    if (eventsWithJunctionRecord.length === 0) {
      return [];
    }

    const sourceRecordsByRecordId =
      await this.timelineActivityTargetQueryService.findSourceRecordsByRecordId(
        {
          rule,
          recordIds: eventsWithJunctionRecord.map(
            ({ sourceRecordId }) => sourceRecordId,
          ),
        },
      );

    // The junction event is the fact; this enrichment read can race the transaction that created the linked record
    return eventsWithJunctionRecord.map(({ event, target, sourceRecordId }) => {
      const sourceRecord = sourceRecordsByRecordId.get(sourceRecordId);

      return buildLinkedPayload({
        rule,
        timelineActivityType,
        target,
        workspaceMemberId: event.workspaceMemberId,
        actor: resolveActor(event.actor),
        linkedRecordId: sourceRecordId,
        linkedRecordCachedName: resolveLinkedRecordCachedName({
          rule,
          record: sourceRecord,
          flatFieldMetadataMaps,
        }),
        happensAt: resolveLinkedTimelineActivityHappensAt({
          event,
          ruleAction,
          happensAtFieldName: rule.happensAtFieldName,
          sourceRecord,
        }),
        properties: {},
      });
    });
  }

  private async buildActorResolver({
    workspaceId,
    events,
  }: {
    workspaceId: string;
    events: ObjectRecordBaseEvent[];
  }): Promise<TimelineActivityActorResolver> {
    const hasActorToName = events.some(
      (event) =>
        isDefined(event.actor) &&
        event.actor.source !== FieldActorSource.MANUAL,
    );

    if (!hasActorToName) {
      return () => undefined;
    }

    const { flatWorkflowMaps, flatAgentMaps, apiKeyMap, flatApplicationMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatWorkflowMaps',
        'flatAgentMaps',
        'apiKeyMap',
        'flatApplicationMaps',
      ]);

    return (eventActor) => {
      if (!isDefined(eventActor)) {
        return undefined;
      }

      const { workflowId, agentId, apiKeyId, applicationId } =
        eventActor.context;

      return buildTimelineActivityActor({
        eventActor,
        workflow: isDefined(workflowId)
          ? findFlatEntityByIdInFlatEntityMaps({
              flatEntityId: workflowId,
              flatEntityMaps: flatWorkflowMaps,
            })
          : undefined,
        agent: isDefined(agentId)
          ? findFlatEntityByIdInFlatEntityMaps({
              flatEntityId: agentId,
              flatEntityMaps: flatAgentMaps,
            })
          : undefined,
        apiKey: isDefined(apiKeyId) ? apiKeyMap[apiKeyId] : undefined,
        application: isDefined(applicationId)
          ? flatApplicationMaps.byId[applicationId]
          : undefined,
      });
    };
  }

  private async enrichEventsWithWorkspaceMemberId({
    events,
  }: {
    events: ObjectRecordBaseEvent[];
  }): Promise<ObjectRecordBaseEvent[]> {
    const userIds = events.map((event) => event.userId).filter(isDefined);

    if (userIds.length === 0) {
      return events;
    }

    const workspaceMemberRepository =
      this.workspaceOrmManager.getRepositoryWithoutPermissionChecks(
        WorkspaceMemberWorkspaceEntity,
      );

    const workspaceMembers = await workspaceMemberRepository.findBy({
      userId: In(userIds),
    });

    return events.map((event) => {
      const workspaceMember = workspaceMembers.find(
        (member) => member.userId === event.userId,
      );

      return isDefined(event.userId) && isDefined(workspaceMember)
        ? { ...event, workspaceMemberId: workspaceMember.id }
        : event;
    });
  }
}
