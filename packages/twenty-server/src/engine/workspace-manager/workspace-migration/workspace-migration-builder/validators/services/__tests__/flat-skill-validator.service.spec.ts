import { FeatureFlagKey } from 'twenty-shared/types';
import { v4 } from 'uuid';

import { createEmptyAllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-all-flat-entity-maps.constant';
import { TWENTY_STANDARD_APPLICATION } from 'src/engine/workspace-manager/twenty-standard-application/constants/twenty-standard-applications';
import { type WorkspaceMigrationBuilderAdditionalCacheDataMaps } from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-builder-additional-cache-data-maps.type';
import { type UniversalFlatSkill } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-skill.type';
import { addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/add-universal-flat-entity-to-universal-flat-entity-maps-through-mutation-or-throw.util';
import { type FlatEntityUpdateValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-update-validation-args.type';
import { FlatSkillValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-skill-validator.service';

const WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER = v4();
const now = new Date().toISOString();

const standardSkill: UniversalFlatSkill = {
  universalIdentifier: v4(),
  applicationUniversalIdentifier:
    TWENTY_STANDARD_APPLICATION.universalIdentifier,
  name: 'workflow-building',
  label: 'Workflow Building',
  icon: null,
  description: null,
  content: 'Build workflows',
  isSystem: false,
  isActive: true,
  overrides: null,
  createdAt: now,
  updatedAt: now,
};

const customSkillWithLegacyName: UniversalFlatSkill = {
  ...standardSkill,
  universalIdentifier: v4(),
  applicationUniversalIdentifier:
    WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
  name: 'meetingPrep',
  label: 'Meeting Prep',
  content: 'Prepare meetings',
};

const buildFeatureFlagsMap =
  (): WorkspaceMigrationBuilderAdditionalCacheDataMaps['featureFlagsMap'] =>
    Object.values(FeatureFlagKey).reduce(
      (featureFlagsMap, key) => ({ ...featureFlagsMap, [key]: false }),
      {} as WorkspaceMigrationBuilderAdditionalCacheDataMaps['featureFlagsMap'],
    );

const buildValidationContext = () => {
  const optimisticFlatEntityMapsAndRelatedFlatEntityMaps =
    createEmptyAllFlatEntityMaps();

  for (const skill of [standardSkill, customSkillWithLegacyName]) {
    addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
      universalFlatEntity: skill,
      universalFlatEntityMapsToMutate:
        optimisticFlatEntityMapsAndRelatedFlatEntityMaps.flatSkillMaps,
    });
  }

  return {
    additionalCacheDataMaps: {
      featureFlagsMap: buildFeatureFlagsMap(),
      billingEntitlements: {},
    },
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps,
    finalFlatEntityMaps:
      optimisticFlatEntityMapsAndRelatedFlatEntityMaps.flatSkillMaps,
    workspaceId: v4(),
    buildOptions: {
      isSystemBuild: false,
      applicationUniversalIdentifier:
        WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
      workspaceCustomApplicationUniversalIdentifier:
        WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
      flatApplicationMaps: { byId: {}, idByUniversalIdentifier: {} },
    },
  };
};

const validateWorkspaceUpdate = ({
  flatEntityUpdate,
  universalIdentifier = standardSkill.universalIdentifier,
}: {
  flatEntityUpdate: FlatEntityUpdateValidationArgs<'skill'>['flatEntityUpdate'];
  universalIdentifier?: string;
}) =>
  new FlatSkillValidatorService().validateFlatSkillUpdate({
    ...buildValidationContext(),
    flatEntityUpdate,
    universalIdentifier,
  });

const validateWorkspaceCreation = (name: string) =>
  new FlatSkillValidatorService().validateFlatSkillCreation({
    ...buildValidationContext(),
    remainingFlatEntityMapsToValidate: { byUniversalIdentifier: {} },
    flatEntityToValidate: {
      ...customSkillWithLegacyName,
      universalIdentifier: v4(),
      name,
    },
  });

const errorCodes = (result: { errors: { code: string }[] }) =>
  result.errors.map(({ code }) => code);

describe('FlatSkillValidatorService', () => {
  it('accepts workspace overrides on a standard skill', () => {
    const result = validateWorkspaceUpdate({
      flatEntityUpdate: {
        overrides: {
          [WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER]: {
            label: 'Workspace label',
            isActive: false,
          },
        },
      },
    });

    expect(errorCodes(result)).toEqual([]);
  });

  it('refuses a direct edit of a standard skill', () => {
    const result = validateWorkspaceUpdate({
      flatEntityUpdate: { label: 'Workspace label' },
    });

    expect(errorCodes(result)).toEqual(['SKILL_IS_STANDARD']);
  });

  it('refuses an override that empties the skill content', () => {
    const result = validateWorkspaceUpdate({
      flatEntityUpdate: {
        overrides: {
          [WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER]: { content: '' },
        },
      },
    });

    expect(errorCodes(result)).toEqual(['INVALID_SKILL_INPUT']);
  });

  it('accepts a new skill with a valid name', () => {
    expect(errorCodes(validateWorkspaceCreation('lead-scoring'))).toEqual([]);
  });

  it.each(['leadScoring', 'Lead Scoring', 'lead_scoring'])(
    'refuses a new skill named %j',
    (name) => {
      expect(errorCodes(validateWorkspaceCreation(name))).toEqual([
        'INVALID_SKILL_INPUT',
      ]);
    },
  );

  it('keeps accepting edits to a skill whose existing name is invalid', () => {
    const result = validateWorkspaceUpdate({
      flatEntityUpdate: {
        content: 'Prepare meetings with the account history',
      },
      universalIdentifier: customSkillWithLegacyName.universalIdentifier,
    });

    expect(errorCodes(result)).toEqual([]);
  });

  it('accepts a rename to a valid name', () => {
    const result = validateWorkspaceUpdate({
      flatEntityUpdate: { name: 'meeting-prep' },
      universalIdentifier: customSkillWithLegacyName.universalIdentifier,
    });

    expect(errorCodes(result)).toEqual([]);
  });

  it('refuses a rename to an invalid name', () => {
    const result = validateWorkspaceUpdate({
      flatEntityUpdate: { name: 'MeetingPrep' },
      universalIdentifier: customSkillWithLegacyName.universalIdentifier,
    });

    expect(errorCodes(result)).toEqual(['INVALID_SKILL_INPUT']);
  });
});
