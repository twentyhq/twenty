import { type FieldManifestOptions } from '@/application/fieldManifestOptionsType';
import { type FieldPermissionAction } from '@/application/fieldPermissionActionType';
import { type SyncableEntityOptions } from '@/application/syncableEntityOptionsType';
import {
  type FieldMetadataDefaultValue,
  type FieldMetadataFormula,
  type FieldMetadataType,
  type FieldMetadataUniversalSettings,
  type RelationAndMorphRelationFieldMetadataType,
} from '@/types';

type BaseRegularFieldManifest<
  T extends FieldMetadataType = Exclude<
    FieldMetadataType,
    RelationAndMorphRelationFieldMetadataType
  >,
> = SyncableEntityOptions & {
  type: T;
  name: string;
  label: string;
  description?: string;
  icon?: string;
  options?: FieldManifestOptions<T>;
  universalSettings?: FieldMetadataUniversalSettings<T>;
  formula?: Pick<
    FieldMetadataFormula,
    'expression' | 'currencyCodeExpression' | 'evaluation'
  > | null;
  isUIEditable?: boolean;
  disabledFieldPermissionActions?: FieldPermissionAction[];
  /** @deprecated Use `defineIndex` with `isUnique` instead. */
  isUnique?: boolean;
  isLabelSyncedWithName?: boolean;
  isSearchable?: boolean;
  isAuditLogged?: boolean;
  objectUniversalIdentifier: string;
};

type RegularFieldManifestNullability<T extends FieldMetadataType> =
  | {
      defaultValue: FieldMetadataDefaultValue<T>;
      isNullable?: boolean;
    }
  | {
      defaultValue?: FieldMetadataDefaultValue<T>;
      isNullable?: true;
    };

export type RegularFieldManifest<
  T extends FieldMetadataType = Exclude<
    FieldMetadataType,
    RelationAndMorphRelationFieldMetadataType
  >,
> = BaseRegularFieldManifest<T> & RegularFieldManifestNullability<T>;

export type RelationFieldManifest<
  T extends RelationAndMorphRelationFieldMetadataType =
    RelationAndMorphRelationFieldMetadataType,
> = Omit<
  BaseRegularFieldManifest<T>,
  'universalSettings' | 'formula' | 'type'
> & {
  type: T;
  isNullable?: boolean;
  defaultValue?: FieldMetadataDefaultValue<T>;
  relationTargetFieldMetadataUniversalIdentifier: string;
  relationTargetObjectMetadataUniversalIdentifier: string;
  universalSettings: FieldMetadataUniversalSettings<T>;
} & ([T] extends [FieldMetadataType.MORPH_RELATION]
    ? {
        morphId: string;
      }
    : {
        morphId?: undefined;
      });

export type FieldManifest<T extends FieldMetadataType = FieldMetadataType> =
  T extends RelationAndMorphRelationFieldMetadataType
    ? RelationFieldManifest<
        Extract<T, RelationAndMorphRelationFieldMetadataType>
      >
    : RegularFieldManifest<
        Exclude<T, RelationAndMorphRelationFieldMetadataType>
      >;
