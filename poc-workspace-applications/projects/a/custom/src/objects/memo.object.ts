import {
  defineObject,
  FieldType,
  ObjectOpenRecordIn,
  getFieldUniversalIdentifier,
} from 'twenty-sdk/define';

import application from '../application-config';

export default defineObject({
  universalIdentifier: '1d1b2a93-b05c-4c98-ac43-8953f0177740',
  nameSingular: 'memo',
  namePlural: 'memos',
  labelSingular: 'Memo',
  labelPlural: 'Memos',
  icon: 'IconNote',
  color: null,
  isLabelSyncedWithName: false,
  isSearchable: true,
  isUICreatable: true,
  isUIEditable: true,
  openRecordIn: ObjectOpenRecordIn.USER_CHOICE,
  labelIdentifierFieldMetadataUniversalIdentifier: getFieldUniversalIdentifier({
    applicationUniversalIdentifier: application.config.universalIdentifier,
    objectUniversalIdentifier: '1d1b2a93-b05c-4c98-ac43-8953f0177740',
    name: 'name',
  }),
  imageIdentifierFieldMetadataUniversalIdentifier: null,
  fields: [
    {
      universalIdentifier: getFieldUniversalIdentifier({
        applicationUniversalIdentifier: application.config.universalIdentifier,
        objectUniversalIdentifier: '1d1b2a93-b05c-4c98-ac43-8953f0177740',
        name: 'name',
      }),
      type: FieldType.TEXT,
      name: 'name',
      label: 'Name',
      description: 'Name',
      icon: 'IconAbc',
      options: null,
      defaultValue: null,
      isUIEditable: true,
      isNullable: true,
      isUnique: false,
      isSearchable: true,
      isAuditLogged: true,
      isLabelSyncedWithName: false,
      universalSettings: null,
      formula: null,
    },
  ],
});
