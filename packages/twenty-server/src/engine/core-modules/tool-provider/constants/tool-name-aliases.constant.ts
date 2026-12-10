// Old names of renamed tools; drop each entry one release after its rename
export const TOOL_NAME_ALIASES: Readonly<Record<string, string>> = {
  get_views: 'list_views',
  get_view_fields: 'list_view_fields',
  get_view_filters: 'list_view_filters',
  get_view_sorts: 'list_view_sorts',
  get_validation_rules: 'list_validation_rules',
  add_page_layout_tab: 'create_page_layout_tab',
  add_page_layout_widget: 'create_page_layout_widget',
  find_campaign_suppressions: 'list_campaign_suppressions',
};
