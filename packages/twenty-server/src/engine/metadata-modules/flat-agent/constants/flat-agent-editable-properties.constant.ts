import { type MetadataEntityPropertyName } from 'src/engine/metadata-modules/flat-entity/constant/all-entity-properties-configuration-by-metadata-name.constant';

export const FLAT_AGENT_EDITABLE_PROPERTIES = [
  'name',
  'label',
  'icon',
  'avatarColor',
  'avatarShape',
  'avatarFace',
  'description',
  'prompt',
  'modelId',
  'responseFormat',
  'modelConfiguration',
  'humanReview',
  'isActive',
] as const satisfies MetadataEntityPropertyName<'agent'>[];
