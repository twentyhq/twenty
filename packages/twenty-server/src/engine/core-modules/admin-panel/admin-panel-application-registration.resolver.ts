import { UseGuards } from '@nestjs/common';
import { Context, Int, Parent, ResolveField } from '@nestjs/graphql';

import { AdminResolver } from 'src/engine/api/graphql/graphql-config/decorators/admin-resolver.decorator';
import { ApplicationRegistrationAssetUrlService } from 'src/engine/core-modules/application/application-registration/application-registration-asset-url.service';
import { ApplicationRegistrationEntity } from 'src/engine/core-modules/application/application-registration/application-registration.entity';
import { ApplicationRegistrationConfigurationIssue } from 'src/engine/core-modules/application/application-registration/enums/application-registration-configuration-issue.enum';
import { type AdminApplicationRegistrationListItem } from 'src/engine/core-modules/application/application-registration/dtos/paginated-application-registrations.dto';
import { getApplicationAuthorDisplayName } from 'src/engine/core-modules/application/application-registration/utils/get-application-author-display-name.util';
import { ApplicationBillingOperationAmountDTO } from 'src/engine/core-modules/application/dtos/application-billing-operation-amount.dto';
import { ApplicationBillingPriceDTO } from 'src/engine/core-modules/application/dtos/application-billing-price.dto';
import { toApplicationBillingOperationAmountDtos } from 'src/engine/core-modules/application/utils/to-application-billing-operation-amount-dtos.util';
import { toApplicationBillingPriceDto } from 'src/engine/core-modules/application/utils/to-application-billing-price-dto.util';
import { type IDataloaders } from 'src/engine/dataloaders/dataloader.interface';
import { NoPermissionGuard } from 'src/engine/guards/no-permission.guard';

@AdminResolver(() => ApplicationRegistrationEntity)
export class AdminPanelApplicationRegistrationResolver {
  constructor(
    private readonly applicationRegistrationAssetUrlService: ApplicationRegistrationAssetUrlService,
  ) {}

  @ResolveField(() => Boolean)
  @UseGuards(NoPermissionGuard)
  async isConfigured(
    @Parent()
    registration:
      | ApplicationRegistrationEntity
      | AdminApplicationRegistrationListItem,
    @Context() context: { loaders: IDataloaders },
  ): Promise<boolean> {
    if ('isConfigured' in registration) {
      return registration.isConfigured;
    }

    const configurationIssues =
      await context.loaders.applicationRegistrationConfigurationIssuesLoader.load(
        { applicationRegistrationId: registration.id },
      );

    return configurationIssues.length === 0;
  }

  @ResolveField(() => [ApplicationRegistrationConfigurationIssue])
  @UseGuards(NoPermissionGuard)
  async configurationIssues(
    @Parent()
    registration:
      | ApplicationRegistrationEntity
      | AdminApplicationRegistrationListItem,
    @Context() context: { loaders: IDataloaders },
  ): Promise<ApplicationRegistrationConfigurationIssue[]> {
    return context.loaders.applicationRegistrationConfigurationIssuesLoader.load(
      { applicationRegistrationId: registration.id },
    );
  }

  @ResolveField(() => Int)
  @UseGuards(NoPermissionGuard)
  async installCount(
    @Parent()
    registration:
      | ApplicationRegistrationEntity
      | AdminApplicationRegistrationListItem,
    @Context() context: { loaders: IDataloaders },
  ): Promise<number> {
    if ('installCount' in registration) {
      return registration.installCount;
    }

    return context.loaders.applicationRegistrationInstallCountLoader.load({
      applicationRegistrationId: registration.id,
    });
  }

  @ResolveField(() => String, { nullable: true })
  @UseGuards(NoPermissionGuard)
  author(@Parent() registration: ApplicationRegistrationEntity): string | null {
    return getApplicationAuthorDisplayName(registration.author);
  }

  @ResolveField(() => String, { nullable: true })
  @UseGuards(NoPermissionGuard)
  logoUrl(
    @Parent() registration: ApplicationRegistrationEntity,
  ): string | null {
    return this.applicationRegistrationAssetUrlService.buildLogoUrl(
      registration,
    );
  }

  @ResolveField(() => [ApplicationBillingPriceDTO])
  @UseGuards(NoPermissionGuard)
  billingPrices(
    @Parent() registration: ApplicationRegistrationEntity,
  ): ApplicationBillingPriceDTO[] {
    return (registration.billingPrices ?? []).map(toApplicationBillingPriceDto);
  }

  @ResolveField(() => [ApplicationBillingOperationAmountDTO])
  @UseGuards(NoPermissionGuard)
  async billingOperationAmounts(
    @Parent() registration: ApplicationRegistrationEntity,
    @Context() context: { loaders: IDataloaders },
  ): Promise<ApplicationBillingOperationAmountDTO[]> {
    const billing =
      await context.loaders.applicationRegistrationBillingLoader.load({
        applicationRegistrationId: registration.id,
      });

    return toApplicationBillingOperationAmountDtos({
      declaredOperations: billing?.operations ?? {},
      billingOperationAmounts: registration.billingOperationAmounts,
      shouldIncludeUndeclaredOperations: true,
      installedOperationNames:
        await context.loaders.applicationRegistrationInstalledBillingOperationNamesLoader.load(
          { applicationRegistrationId: registration.id },
        ),
    });
  }

  @ResolveField(() => [String])
  @UseGuards(NoPermissionGuard)
  galleryImagesUrls(
    @Parent() registration: ApplicationRegistrationEntity,
  ): string[] {
    return this.applicationRegistrationAssetUrlService.buildGalleryImageUrls(
      registration,
    );
  }
}
