import { buildDeviceConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { computePageLayoutWidgetVisibilityUpdate } from 'src/engine/metadata-modules/page-layout/tools/utils/compute-page-layout-widget-visibility-update.util';

describe('computePageLayoutWidgetVisibilityUpdate', () => {
  it('changes nothing when visibility is not sent', () => {
    expect(
      computePageLayoutWidgetVisibilityUpdate({
        visibility: undefined,
        isWidgetConditionalAvailabilityEnabled: false,
        flatRoleMaps: createEmptyFlatEntityMaps(),
      }),
    ).toEqual({});
  });

  it('clears every visibility column when visibility is null', () => {
    expect(
      computePageLayoutWidgetVisibilityUpdate({
        visibility: null,
        isWidgetConditionalAvailabilityEnabled: false,
        flatRoleMaps: createEmptyFlatEntityMaps(),
      }),
    ).toEqual({
      conditionalAvailability: null,
      conditionalAvailabilityExpression: null,
      conditionalDisplay: null,
    });
  });

  it('writes device visibility and clears the legacy visibility columns', () => {
    expect(
      computePageLayoutWidgetVisibilityUpdate({
        visibility: { device: 'MOBILE' },
        isWidgetConditionalAvailabilityEnabled: false,
        flatRoleMaps: createEmptyFlatEntityMaps(),
      }),
    ).toEqual({
      conditionalAvailability: buildDeviceConditionalEvaluationNode('MOBILE'),
      conditionalAvailabilityExpression: null,
      conditionalDisplay: null,
    });
  });

  it('refuses a visibility with neither device nor roles', () => {
    expect(() =>
      computePageLayoutWidgetVisibilityUpdate({
        visibility: { roles: [] },
        isWidgetConditionalAvailabilityEnabled: true,
        flatRoleMaps: createEmptyFlatEntityMaps(),
      }),
    ).toThrow(
      'visibility needs device or roles; use null to show the widget to everyone.',
    );
  });

  it('refuses role visibility when conditional availability is not enabled', () => {
    expect(() =>
      computePageLayoutWidgetVisibilityUpdate({
        visibility: { device: 'DESKTOP', roles: ['Sales'] },
        isWidgetConditionalAvailabilityEnabled: false,
        flatRoleMaps: createEmptyFlatEntityMaps(),
      }),
    ).toThrow(
      'Role-based visibility is not enabled in this workspace; only device is available.',
    );
  });

  it('refuses a role label that matches no assignable role', () => {
    expect(() =>
      computePageLayoutWidgetVisibilityUpdate({
        visibility: { roles: ['Sales'] },
        isWidgetConditionalAvailabilityEnabled: true,
        flatRoleMaps: createEmptyFlatEntityMaps(),
      }),
    ).toThrow('Role "Sales" not found or not assignable to members.');
  });
});
