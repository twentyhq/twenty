import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { In, IsNull, Repository } from 'typeorm';

import { ApplicationRegistrationEntity } from 'src/engine/core-modules/application/application-registration/application-registration.entity';
import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { ApplicationEntity } from 'src/engine/core-modules/application/application.entity';
import { OAuthClientInstallRequestEntity } from 'src/engine/core-modules/application/application-oauth/oauth-client-install/oauth-client-install-request.entity';
import { STALE_REGISTRATION_CLEANUP_BATCH_SIZE } from 'src/engine/core-modules/application/application-oauth/stale-registration-cleanup/constants/stale-registration-cleanup-batch-size.constant';
import { STALE_REGISTRATION_GRACE_PERIOD_DAYS } from 'src/engine/core-modules/application/application-oauth/stale-registration-cleanup/constants/stale-registration-grace-period-days.constant';

@Injectable()
export class StaleRegistrationCleanupService {
  private readonly logger = new Logger(StaleRegistrationCleanupService.name);

  constructor(
    @InjectRepository(ApplicationRegistrationEntity)
    private readonly applicationRegistrationRepository: Repository<ApplicationRegistrationEntity>,
    // Counts installations of a stale registration across every workspace to
    // decide whether it can be deleted.
    // eslint-disable-next-line twenty/prefer-workspace-scoped-repository
    @InjectRepository(ApplicationEntity)
    private readonly applicationRepository: Repository<ApplicationEntity>,
    // Same, for members of any workspace waiting for an admin
    // eslint-disable-next-line twenty/prefer-workspace-scoped-repository
    @InjectRepository(OAuthClientInstallRequestEntity)
    private readonly installRequestRepository: Repository<OAuthClientInstallRequestEntity>,
  ) {}

  async cleanupStaleRegistrations(): Promise<number> {
    const cutoffDate = this.calculateCutoffDate();
    let totalDeleted = 0;
    let lastCreatedAt: Date | undefined;

    while (true) {
      const staleRegistrations = await this.findStaleRegistrationBatch(
        cutoffDate,
        STALE_REGISTRATION_CLEANUP_BATCH_SIZE,
        lastCreatedAt,
      );

      if (staleRegistrations.length === 0) {
        break;
      }

      lastCreatedAt =
        staleRegistrations[staleRegistrations.length - 1].createdAt;

      const staleIds = staleRegistrations.map(
        (registration) => registration.id,
      );

      const registrationsWithInstallations = await this.applicationRepository
        .createQueryBuilder('application')
        .select('application.applicationRegistrationId')
        .where(
          'application.applicationRegistrationId IN (:...registrationIds)',
          { registrationIds: staleIds },
        )
        .andWhere('application.deletedAt IS NULL')
        .groupBy('application.applicationRegistrationId')
        .getRawMany<{ application_applicationRegistrationId: string }>();

      const registrationIdsWithInstallations = new Set(
        registrationsWithInstallations.map(
          (row) => row.application_applicationRegistrationId,
        ),
      );

      const pendingInstallRequests = await this.installRequestRepository.find({
        select: { applicationRegistrationId: true },
        where: {
          applicationRegistrationId: In(staleIds),
          declinedAt: IsNull(),
        },
      });

      const registrationIdsWithPendingRequests = new Set(
        pendingInstallRequests.map(
          ({ applicationRegistrationId }) => applicationRegistrationId,
        ),
      );

      const idsToDelete = staleIds.filter(
        (id) =>
          !registrationIdsWithInstallations.has(id) &&
          !registrationIdsWithPendingRequests.has(id),
      );

      if (idsToDelete.length > 0) {
        await this.applicationRegistrationRepository.softDelete({
          id: In(idsToDelete),
        });

        this.logger.log(
          `Deleted ${idsToDelete.length} stale OAuth registration(s)`,
        );

        totalDeleted += idsToDelete.length;
      }

      if (staleRegistrations.length < STALE_REGISTRATION_CLEANUP_BATCH_SIZE) {
        break;
      }
    }

    return totalDeleted;
  }

  private async findStaleRegistrationBatch(
    cutoffDate: Date,
    batchSize: number,
    afterCreatedAt?: Date,
  ): Promise<Array<{ id: string; createdAt: Date }>> {
    const queryBuilder = this.applicationRegistrationRepository
      .createQueryBuilder('registration')
      .select('registration.id', 'id')
      .addSelect('registration.createdAt', 'createdAt')
      .where('registration.sourceType = :sourceType', {
        sourceType: ApplicationRegistrationSourceType.OAUTH_ONLY,
      })
      .andWhere('registration.createdAt < :cutoffDate', { cutoffDate })
      .orderBy('registration.createdAt', 'ASC')
      .take(batchSize);

    if (afterCreatedAt) {
      queryBuilder.andWhere('registration.createdAt > :afterCreatedAt', {
        afterCreatedAt,
      });
    }

    const rows = await queryBuilder.getRawMany<{
      id: string;
      createdAt: Date;
    }>();

    return rows.map((row) => ({
      id: row.id,
      createdAt: new Date(row.createdAt),
    }));
  }

  private calculateCutoffDate(): Date {
    const cutoffDate = new Date();

    cutoffDate.setUTCHours(0, 0, 0, 0);
    cutoffDate.setUTCDate(
      cutoffDate.getUTCDate() - STALE_REGISTRATION_GRACE_PERIOD_DAYS,
    );

    return cutoffDate;
  }
}
