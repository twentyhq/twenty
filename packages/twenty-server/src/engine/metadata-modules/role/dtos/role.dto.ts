import { Field, HideField, ObjectType } from '@nestjs/graphql';

import { Relation } from 'typeorm';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { WorkspaceMemberDTO } from 'src/engine/core-modules/user/dtos/workspace-member.dto';
import { AgentDTO } from 'src/engine/metadata-modules/ai/ai-agent/dtos/agent.dto';
import { FieldPermissionDTO } from 'src/engine/metadata-modules/object-permission/dtos/field-permission.dto';
import { ObjectPermissionDTO } from 'src/engine/metadata-modules/object-permission/dtos/object-permission.dto';
import { RolePermissionFlagDTO } from 'src/engine/metadata-modules/role-permission-flag/dtos/role-permission-flag.dto';
import { type RoleTargetEntity } from 'src/engine/metadata-modules/role-target/role-target.entity';
import { CAN_ACCESS_ALL_APPLICATIONS_DESCRIPTION } from 'src/engine/metadata-modules/role/constants/can-access-all-applications-description.constant';
import { LEGACY_INBOX_CHANNEL_ACCESS_DEPRECATION_REASON } from 'src/engine/metadata-modules/role/constants/legacy-inbox-channel-access-deprecation-reason.constant';
import { RowLevelPermissionPredicateGroupDTO } from 'src/engine/metadata-modules/row-level-permission-predicate/dtos/row-level-permission-predicate-group.dto';
import { RowLevelPermissionRuleDTO } from 'src/engine/metadata-modules/row-level-permission-predicate/dtos/row-level-permission-rule.dto';
import { RowLevelPermissionPredicateDTO } from 'src/engine/metadata-modules/row-level-permission-predicate/dtos/row-level-permission-predicate.dto';

@ObjectType('ApiKeyForRole')
export class ApiKeyForRoleDTO {
  @Field(() => UUIDScalarType, { nullable: false })
  id: string;

  @Field({ nullable: false })
  name: string;

  @Field(() => Date, { nullable: false })
  expiresAt: Date;

  @Field(() => Date, { nullable: true })
  revokedAt?: Date | null;
}

@ObjectType('Role')
export class RoleDTO {
  @Field(() => UUIDScalarType, { nullable: false })
  id: string;

  @Field(() => UUIDScalarType, { nullable: true })
  universalIdentifier?: string;

  @Field(() => UUIDScalarType)
  applicationId: string;

  @Field({ nullable: false })
  label: string;

  @Field({ nullable: true })
  description?: string;

  @Field({ nullable: true })
  icon?: string;

  @Field({ nullable: false })
  isEditable: boolean;

  @Field({ nullable: false })
  canBeAssignedToUsers: boolean;

  @Field({ nullable: false })
  canBeAssignedToAgents: boolean;

  @Field({ nullable: false })
  canBeAssignedToApiKeys: boolean;

  @HideField()
  roleTargets?: Relation<RoleTargetEntity[]>;

  @Field(() => [WorkspaceMemberDTO])
  workspaceMembers?: WorkspaceMemberDTO[];

  @Field(() => [AgentDTO])
  agents?: AgentDTO[];

  @Field(() => [ApiKeyForRoleDTO])
  apiKeys?: ApiKeyForRoleDTO[];

  @Field({ nullable: false })
  canUpdateAllSettings: boolean;

  @Field({ nullable: false })
  canAccessAllTools: boolean;

  @Field({
    nullable: false,
    description: CAN_ACCESS_ALL_APPLICATIONS_DESCRIPTION,
  })
  canAccessAllApplications: boolean;

  @Field({ deprecationReason: LEGACY_INBOX_CHANNEL_ACCESS_DEPRECATION_REASON })
  canAccessAllAgentChatChannels: boolean;

  @Field({ nullable: false })
  canReadAllObjectRecords: boolean;

  @Field({ nullable: false })
  canUpdateAllObjectRecords: boolean;

  @Field({ nullable: false })
  canSoftDeleteAllObjectRecords: boolean;

  @Field({ nullable: false })
  canDestroyAllObjectRecords: boolean;

  @Field(() => [RolePermissionFlagDTO], { nullable: true })
  permissionFlags?: RolePermissionFlagDTO[];

  @Field(() => [ObjectPermissionDTO], { nullable: true })
  objectPermissions?: ObjectPermissionDTO[];

  @Field(() => [FieldPermissionDTO], { nullable: true })
  fieldPermissions?: FieldPermissionDTO[];

  @Field(() => [FieldPermissionDTO], { nullable: true })
  rowLevelPermissionFieldPermissions?: FieldPermissionDTO[];

  @Field(() => [RowLevelPermissionPredicateDTO], { nullable: true })
  rowLevelPermissionPredicates?: RowLevelPermissionPredicateDTO[];

  @Field(() => [RowLevelPermissionPredicateGroupDTO], { nullable: true })
  rowLevelPermissionPredicateGroups?: RowLevelPermissionPredicateGroupDTO[];

  @Field(() => [RowLevelPermissionRuleDTO], { nullable: true })
  rowLevelPermissionRules?: RowLevelPermissionRuleDTO[];
}
