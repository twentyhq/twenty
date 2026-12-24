/* @license Enterprise */

import { Field, ObjectType, registerEnumType } from '@nestjs/graphql';
import graphqlTypeJson from 'graphql-type-json';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  type Relation,
  UpdateDateColumn,
} from 'typeorm';

import type Stripe from 'stripe';

// Normalizes Stripe's expandable fields, which break TypeORM's DeepPartialEntity
export type AutomaticTaxJson = {
  disabled_reason: Stripe.Subscription.AutomaticTax['disabled_reason'];
  enabled: boolean;
  liability: {
    type: Stripe.Subscription.AutomaticTax.Liability.Type;
    account?: string;
  } | null;
};

export type CancellationDetailsJson = {
  comment: string | null;
  feedback: Stripe.Subscription.CancellationDetails.Feedback | null;
  reason: Stripe.Subscription.CancellationDetails.Reason | null;
};

import { ADD_PLAN_APPLICATION_BILLING_TO_BILLING_SUBSCRIPTION_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-76/add-plan-application-billing-to-billing-subscription-upgrade-command-name.constant';
import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { BillingSubscriptionSchedulePhaseDTO } from 'src/engine/core-modules/billing/dtos/billing-subscription-schedule-phase.dto';
import { BillingSubscriptionItemDTO } from 'src/engine/core-modules/billing/dtos/billing-subscription-item.dto';
import { BillingCustomerEntity } from 'src/engine/core-modules/billing/entities/billing-customer.entity';
import { BillingSubscriptionItemEntity } from 'src/engine/core-modules/billing/entities/billing-subscription-item.entity';
import { BillingSubscriptionCollectionMethod } from 'src/engine/core-modules/billing/enums/billing-subscription-collection-method.enum';
import { SubscriptionInterval } from 'src/engine/core-modules/billing/enums/billing-subscription-interval.enum';
import { SubscriptionStatus } from 'src/engine/core-modules/billing/enums/billing-subscription-status.enum';
import { type SubscribedPlanApplicationBilling } from 'src/engine/core-modules/billing/types/subscribed-plan-application-billing.type';
import { WasIntroducedInUpgrade } from 'src/engine/core-modules/upgrade/decorators/was-introduced-in-upgrade.decorator';
import { WorkspaceRelatedEntity } from 'src/engine/workspace-manager/types/workspace-related-entity.type';

registerEnumType(SubscriptionStatus, { name: 'SubscriptionStatus' });
registerEnumType(SubscriptionInterval, { name: 'SubscriptionInterval' });
registerEnumType(BillingSubscriptionCollectionMethod, {
  name: 'BillingSubscriptionCollectionMethod',
});

@Entity({ name: 'billingSubscription', schema: 'core' })
@Index('IDX_BILLING_SUBSCRIPTION_WORKSPACE_ID_UNIQUE', ['workspaceId'], {
  unique: true,
  where: `status IN ('trialing', 'active', 'past_due', 'incomplete', 'incomplete_expired', 'unpaid', 'paused')`,
})
@ObjectType('BillingSubscription')
export class BillingSubscriptionEntity extends WorkspaceRelatedEntity {
  @Field(() => UUIDScalarType)
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ nullable: true, type: 'timestamptz' })
  deletedAt?: Date;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;

  @Column({ nullable: false })
  stripeCustomerId: string;

  @Column({ unique: true, nullable: false })
  stripeSubscriptionId: string;

  @Field(() => SubscriptionStatus)
  @Column({
    type: 'enum',
    enum: Object.values(SubscriptionStatus),
    nullable: false,
  })
  status: SubscriptionStatus;

  @Field(() => SubscriptionInterval, { nullable: true })
  @Column({
    type: 'enum',
    enum: Object.values(SubscriptionInterval),
    nullable: true,
  })
  interval: SubscriptionInterval;

  @Field(() => [BillingSubscriptionItemDTO], { nullable: true })
  @OneToMany(
    () => BillingSubscriptionItemEntity,
    (billingSubscriptionItem) => billingSubscriptionItem.billingSubscription,
  )
  billingSubscriptionItems: Relation<BillingSubscriptionItemEntity[]>;

  @ManyToOne(
    () => BillingCustomerEntity,
    (billingCustomer) => billingCustomer.billingSubscriptions,
    {
      nullable: false,
      onDelete: 'CASCADE',
      createForeignKeyConstraints: false,
    },
  )
  @JoinColumn({
    referencedColumnName: 'stripeCustomerId',
    name: 'stripeCustomerId',
  })
  billingCustomer: Relation<BillingCustomerEntity>;

  @Field(() => Boolean, { nullable: true })
  @Column({ nullable: false, default: false })
  cancelAtPeriodEnd: boolean;

  @Field(() => String, { nullable: true })
  @Column({ nullable: false, default: 'USD' })
  currency: string;

  @Field(() => Date, { nullable: true })
  @Column({
    nullable: false,
    type: 'timestamptz',
    default: () => 'CURRENT_TIMESTAMP',
  })
  currentPeriodEnd: Date;

  @Column({
    nullable: false,
    type: 'timestamptz',
    default: () => 'CURRENT_TIMESTAMP',
  })
  currentPeriodStart: Date;

  // Stripe only reports the current window, so the previous boundary is unrecoverable once it advances;
  // written whenever the period moves, and read by the rollover to bound the usage it settles
  @Column({ nullable: true, type: 'timestamptz' })
  previousPeriodStart: Date | null;

  @Column({ nullable: true, type: 'integer' })
  currentPeriodMaxSeats: number | null;

  @Column({ nullable: true, type: 'integer' })
  previousPeriodMaxSeats: number | null;

  @Field(() => graphqlTypeJson)
  @Column({ nullable: false, type: 'jsonb', default: {} })
  metadata: Stripe.Metadata;

  @Field(() => [BillingSubscriptionSchedulePhaseDTO])
  @Column({ nullable: false, type: 'jsonb', default: [] })
  phases: Array<BillingSubscriptionSchedulePhaseDTO>;

  @Field(() => Date, { nullable: true })
  @Column({ nullable: true, type: 'timestamptz' })
  cancelAt: Date | null;

  @Column({
    nullable: true,
    type: 'timestamptz',
  })
  canceledAt: Date | null;

  @Column({ nullable: true, type: 'jsonb' })
  automaticTax: AutomaticTaxJson | null;

  @Column({ nullable: true, type: 'jsonb' })
  cancellationDetails: CancellationDetailsJson | null;

  @Field(() => BillingSubscriptionCollectionMethod, { nullable: true })
  @Column({
    nullable: false,
    type: 'enum',
    enum: Object.values(BillingSubscriptionCollectionMethod),
    default: BillingSubscriptionCollectionMethod.CHARGE_AUTOMATICALLY,
  })
  collectionMethod: BillingSubscriptionCollectionMethod;

  @Column({ nullable: true, type: 'timestamptz' })
  endedAt: Date | null;

  @Column({ nullable: true, type: 'timestamptz' })
  trialStart: Date | null;

  @Column({ nullable: true, type: 'timestamptz' })
  trialEnd: Date | null;

  // What the plan included for each application when the customer took it: later changes only apply to new customers
  @WasIntroducedInUpgrade({
    upgradeCommandName:
      ADD_PLAN_APPLICATION_BILLING_TO_BILLING_SUBSCRIPTION_UPGRADE_COMMAND_NAME,
  })
  @Column({ nullable: true, type: 'jsonb' })
  planApplicationBilling: SubscribedPlanApplicationBilling | null;
}
