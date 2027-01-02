import { type TwentyPermissionFlag } from '@/application/twentyPermissionFlagType';

import { ItemPermissionFlag } from './ItemPermissionFlag';
import { SystemPermissionFlag } from './SystemPermissionFlag';

export const TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER = {
  ...SystemPermissionFlag,
  [ItemPermissionFlag.WORKFLOW_READ]: '04ae5211-c3a3-490d-9232-f11651196f22',
  [ItemPermissionFlag.WORKFLOW_CREATE]: 'c492d728-c4d4-4a66-a7dc-30adc054da34',
  [ItemPermissionFlag.WORKFLOW_CREATE_PRIVATE]:
    '95d030a0-6bba-4978-b2db-f6d867f0e76d',
  [ItemPermissionFlag.WORKFLOW_UPDATE]: '7873414f-ccdf-4f18-b8de-515351b17a9e',
  [ItemPermissionFlag.WORKFLOW_DELETE]: '88745900-ff42-4564-b55d-491ff0d6f9fe',
  [ItemPermissionFlag.WORKFLOW_RUN]: '4534654b-b92c-4505-86ab-c06224c8c527',
  [ItemPermissionFlag.WORKFLOW_SHARE]: 'b545889a-e8dc-4795-9d6d-6a9bb7e2ba2e',
  [ItemPermissionFlag.LOGIC_FUNCTION_READ]:
    'c3b56c91-37ed-4364-a0cf-1cd169f72495',
  [ItemPermissionFlag.LOGIC_FUNCTION_CREATE]:
    '5b9d61a4-b32b-41cf-aea2-9630965a8405',
  [ItemPermissionFlag.LOGIC_FUNCTION_UPDATE]:
    '6c885eb1-29d6-4eab-a0d4-0837e802f364',
  [ItemPermissionFlag.LOGIC_FUNCTION_DELETE]:
    'c4ba22a4-a9c1-4843-89bd-4240064769db',
  [ItemPermissionFlag.LOGIC_FUNCTION_RUN]:
    'ba3b7cbb-9428-4c9f-8815-d73aff295661',
  [ItemPermissionFlag.AGENT_READ]: '437363d3-1059-40eb-a315-5aab989d7f98',
  [ItemPermissionFlag.AGENT_CREATE]: '120b08ef-b175-407b-9f8d-c5771aae0cbc',
  [ItemPermissionFlag.AGENT_CREATE_PRIVATE]:
    'e3fe9409-8495-41dd-b777-b64a66fdba66',
  [ItemPermissionFlag.AGENT_UPDATE]: '47e9c802-7b63-4a94-aedc-d2ab7f9212ef',
  [ItemPermissionFlag.AGENT_DELETE]: '950b2421-acbe-4182-956d-d9d0daf083c9',
  [ItemPermissionFlag.AGENT_RUN]: '17f4de98-dbdc-4c94-9d3d-893ca2cc0163',
  [ItemPermissionFlag.AGENT_SHARE]: '4b4b8ed7-eb4a-4b69-a831-ecf5230b0dc1',
  [ItemPermissionFlag.WEBHOOK_READ]: 'c5db5964-7e05-4e1b-aa86-6d4b466e8303',
  [ItemPermissionFlag.WEBHOOK_CREATE]: '61eb812e-1f4d-40ae-a977-1999dc751159',
  [ItemPermissionFlag.WEBHOOK_UPDATE]: 'd3db37ba-435b-4990-8418-d151eb038d2c',
  [ItemPermissionFlag.WEBHOOK_DELETE]: '51c1c7bf-7723-46db-a67d-af07225fd0cb',
  [ItemPermissionFlag.VIEW_READ]: 'cbb3265e-3551-4f80-8253-1bb787239363',
  [ItemPermissionFlag.VIEW_CREATE]: '615ec978-158a-4a72-8683-af9198c14ab5',
  [ItemPermissionFlag.VIEW_UPDATE]: '8b77ca29-c2b5-4cae-9847-8a797e0a779b',
  [ItemPermissionFlag.VIEW_DELETE]: '14ce880d-be63-4690-abc6-96cfefe5d89c',
  [ItemPermissionFlag.VIEW_SHARE]: '39337376-bc1d-435f-ac7a-6566ea64bf69',
  [ItemPermissionFlag.PAGE_READ]: 'fc5aaeb0-9519-42e9-8c4b-681eaf0dd879',
  [ItemPermissionFlag.PAGE_CREATE]: '5ec5ae40-f059-4f92-a4db-adffc0093a75',
  [ItemPermissionFlag.PAGE_CREATE_PRIVATE]:
    '6f307144-63a0-45e6-b46a-30bce32d64e0',
  [ItemPermissionFlag.PAGE_UPDATE]: 'c0658777-6661-4a75-a5f9-fb624d8e3ec4',
  [ItemPermissionFlag.PAGE_DELETE]: '4ecbf825-1fb0-44aa-b75a-4ce2370e8289',
  [ItemPermissionFlag.PAGE_SHARE]: 'ead6bc72-640e-4cb4-95a2-ca2c2dbf3a12',
  [ItemPermissionFlag.RECORD_LAYOUT_UPDATE]:
    '8a9bb9a5-4c62-42d0-bd7a-bf1401b86d5b',
  [ItemPermissionFlag.NAVIGATION_UPDATE]:
    '8f2e7182-eee3-4f06-bafa-db8be640008f',
  [ItemPermissionFlag.FRONT_COMPONENT_CREATE]:
    '8ea8057d-4a99-4b9d-adf0-4c688d342a99',
  [ItemPermissionFlag.FRONT_COMPONENT_UPDATE]:
    '30bf328a-ec09-47a7-8b21-1f2541f6cb46',
  [ItemPermissionFlag.FRONT_COMPONENT_DELETE]:
    'd813a9b8-4418-490f-8523-727588379437',
  [ItemPermissionFlag.INBOX_CHANNEL_OPEN]:
    '78be9e3a-37f8-4597-ae8f-fded2dca1a7a',
} as const satisfies Record<TwentyPermissionFlag, string>;
