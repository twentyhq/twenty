import { EngineComponentKey } from 'src/engine/metadata-modules/command-menu-item/enums/engine-component-key.enum';
import { findCommandMenuItemRequiredApplicationIds } from 'src/engine/metadata-modules/command-menu-item/utils/find-command-menu-item-required-application-ids.util';
import { type FlatFrontComponent } from 'src/engine/metadata-modules/flat-front-component/types/flat-front-component.type';
import { type FlatFrontComponentMaps } from 'src/engine/metadata-modules/flat-front-component/types/flat-front-component-maps.type';

const FRONT_COMPONENT_ID = 'front-component-id';
const FRONT_COMPONENT_APPLICATION_ID = 'front-component-application-id';

const flatFrontComponentMaps: FlatFrontComponentMaps = {
  byUniversalIdentifier: {
    'front-component': {
      id: FRONT_COMPONENT_ID,
      applicationId: FRONT_COMPONENT_APPLICATION_ID,
    } as FlatFrontComponent,
  },
  universalIdentifierById: { [FRONT_COMPONENT_ID]: 'front-component' },
  universalIdentifiersByApplicationId: {},
};

describe('findCommandMenuItemRequiredApplicationIds', () => {
  it("requires the application of the front component it opens, not the item's", () => {
    expect(
      findCommandMenuItemRequiredApplicationIds({
        commandMenuItem: {
          engineComponentKey: EngineComponentKey.FRONT_COMPONENT_RENDERER,
          frontComponentId: FRONT_COMPONENT_ID,
        },
        flatFrontComponentMaps,
      }),
    ).toEqual([FRONT_COMPONENT_APPLICATION_ID]);
  });

  it('requires no application to trigger a workflow, which checks its steps when it runs', () => {
    expect(
      findCommandMenuItemRequiredApplicationIds({
        commandMenuItem: {
          engineComponentKey: EngineComponentKey.TRIGGER_WORKFLOW_VERSION,
        },
        flatFrontComponentMaps,
      }),
    ).toEqual([]);
  });

  it('requires no application for a front component that no longer exists', () => {
    expect(
      findCommandMenuItemRequiredApplicationIds({
        commandMenuItem: {
          engineComponentKey: EngineComponentKey.FRONT_COMPONENT_RENDERER,
          frontComponentId: 'deleted-front-component-id',
        },
        flatFrontComponentMaps,
      }),
    ).toEqual([]);
  });
});
