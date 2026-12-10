import { Injectable } from '@nestjs/common';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type ViewChildEntityKind } from 'src/engine/metadata-modules/view/types/view-permissions.type';
import { FlatEntityMapsVisibleToCallerService } from 'src/engine/permissions/metadata-permissions/services/flat-entity-maps-visible-to-caller.service';

@Injectable()
export class ViewEntityLookupService {
  constructor(
    private readonly flatEntityMapsVisibleToCallerService: FlatEntityMapsVisibleToCallerService,
  ) {}

  async findViewIdByEntityIdAndKind({
    kind,
    entityId,
    workspaceId,
    authContext,
  }: {
    kind: ViewChildEntityKind;
    entityId: string;
    workspaceId: string;
    authContext?: WorkspaceAuthContext;
  }): Promise<string | null> {
    switch (kind) {
      case 'viewField': {
        const { flatViewFieldMaps } =
          await this.flatEntityMapsVisibleToCallerService.getOrRecomputeFlatEntityMapsVisibleToCaller(
            { workspaceId, flatMapsKeys: ['flatViewFieldMaps'], authContext },
          );

        return (
          findFlatEntityByIdInFlatEntityMaps({
            flatEntityId: entityId,
            flatEntityMaps: flatViewFieldMaps,
          })?.viewId ?? null
        );
      }

      case 'viewFieldGroup': {
        const { flatViewFieldGroupMaps } =
          await this.flatEntityMapsVisibleToCallerService.getOrRecomputeFlatEntityMapsVisibleToCaller(
            {
              workspaceId,
              flatMapsKeys: ['flatViewFieldGroupMaps'],
              authContext,
            },
          );

        return (
          findFlatEntityByIdInFlatEntityMaps({
            flatEntityId: entityId,
            flatEntityMaps: flatViewFieldGroupMaps,
          })?.viewId ?? null
        );
      }

      case 'viewFilter': {
        const { flatViewFilterMaps } =
          await this.flatEntityMapsVisibleToCallerService.getOrRecomputeFlatEntityMapsVisibleToCaller(
            { workspaceId, flatMapsKeys: ['flatViewFilterMaps'], authContext },
          );

        return (
          findFlatEntityByIdInFlatEntityMaps({
            flatEntityId: entityId,
            flatEntityMaps: flatViewFilterMaps,
          })?.viewId ?? null
        );
      }

      case 'viewFilterGroup': {
        const { flatViewFilterGroupMaps } =
          await this.flatEntityMapsVisibleToCallerService.getOrRecomputeFlatEntityMapsVisibleToCaller(
            {
              workspaceId,
              flatMapsKeys: ['flatViewFilterGroupMaps'],
              authContext,
            },
          );

        return (
          findFlatEntityByIdInFlatEntityMaps({
            flatEntityId: entityId,
            flatEntityMaps: flatViewFilterGroupMaps,
          })?.viewId ?? null
        );
      }

      case 'viewGroup': {
        const { flatViewGroupMaps } =
          await this.flatEntityMapsVisibleToCallerService.getOrRecomputeFlatEntityMapsVisibleToCaller(
            { workspaceId, flatMapsKeys: ['flatViewGroupMaps'], authContext },
          );

        return (
          findFlatEntityByIdInFlatEntityMaps({
            flatEntityId: entityId,
            flatEntityMaps: flatViewGroupMaps,
          })?.viewId ?? null
        );
      }

      case 'viewSort': {
        const { flatViewSortMaps } =
          await this.flatEntityMapsVisibleToCallerService.getOrRecomputeFlatEntityMapsVisibleToCaller(
            { workspaceId, flatMapsKeys: ['flatViewSortMaps'], authContext },
          );

        return (
          findFlatEntityByIdInFlatEntityMaps({
            flatEntityId: entityId,
            flatEntityMaps: flatViewSortMaps,
          })?.viewId ?? null
        );
      }
      default:
        return null;
    }
  }
}
