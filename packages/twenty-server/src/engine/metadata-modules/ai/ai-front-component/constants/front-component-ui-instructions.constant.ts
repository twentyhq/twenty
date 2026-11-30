import { FRONT_COMPONENT_CORE_API_CLIENT_IMPORT_SPECIFIER } from 'src/engine/metadata-modules/ai/ai-front-component/constants/front-component-core-api-client-import-specifier.constant';
import { FRONT_COMPONENT_METADATA_API_CLIENT_IMPORT_SPECIFIER } from 'src/engine/metadata-modules/ai/ai-front-component/constants/front-component-metadata-api-client-import-specifier.constant';
import { FRONT_COMPONENT_UI_IMPORTS } from 'twenty-shared/front-component-build';

export const FRONT_COMPONENT_UI_INSTRUCTIONS = `
Use Twenty's UI components from these imports: ${FRONT_COMPONENT_UI_IMPORTS.join(', ')}.
Before writing JSX, call get_front_component_ui_docs for each Twenty UI component you plan to use. Omit names to discover supported components. Follow the guides for imports, composition and props. Read the theming guide for tokens.
Export a named Component with no props and no default export. Use one source file and import hooks explicitly from react. Twenty supplies styles, theme and ThemeProvider. Use inline theme tokens for layout and all colors, backgrounds and borders in both light and dark mode. Avoid hard-coded colors and var() fallbacks. Wrap controls to fit a 300px-wide widget.
Statically import CoreApiClient from ${FRONT_COMPONENT_CORE_API_CLIENT_IMPORT_SPECIFIER} to read records. Match the preview query and select edges.node, totalCount and pageInfo.hasNextPage. Core reads use sample records in preview and the app client after saving. Do not embed sample data in the source.
For record-page widgets, use useSelectedRecordIds and useSelectedObjectMetadata from twenty-sdk/front-component. Query the selected record by ID, handle an empty selection and reload when it changes. Preview selects the first sample record, which needs a fictional UUID. It only models the viewed record and does not evaluate related-record filters. Dashboard previews have no selection.
Statically import MetadataApiClient from ${FRONT_COMPONENT_METADATA_API_CLIENT_IMPORT_SPECIFIER} to read live workspace metadata, including field options, positions and colors. The preview asks the viewer before its first live metadata read, then uses the same application and user permissions as the saved widget. Both API clients reject mutations in preview.
The public twenty-sdk/front-component API includes context hooks, translation helpers and host actions. Handle rejected host actions in preview, including UI, clipboard and storage changes. The REST-backed inboxMention and inboxReferenceRecord helpers cannot compile because the renderer only supplies Core and Metadata clients.
Do not send workspace metadata or record data to external services unless the user explicitly requests that integration.
`;
