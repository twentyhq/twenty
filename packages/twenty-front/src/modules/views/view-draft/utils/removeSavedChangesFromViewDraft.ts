import { type ViewDraft } from '@/views/view-draft/types/ViewDraft';

// An edit made while the save was running replaces its draft entry, so it is kept
export const removeSavedChangesFromViewDraft = ({
  viewDraft,
  savedViewDraft,
}: {
  viewDraft: ViewDraft;
  savedViewDraft: ViewDraft;
}): ViewDraft => {
  const savedSettings: Record<string, unknown> = savedViewDraft.settings;

  return {
    settings: Object.fromEntries(
      Object.entries(viewDraft.settings).filter(
        ([key, value]) =>
          !(key in savedSettings && savedSettings[key] === value),
      ),
    ),
    viewFields: viewDraft.viewFields.filter(
      (viewField) => !savedViewDraft.viewFields.includes(viewField),
    ),
    removedViewFieldIds: viewDraft.removedViewFieldIds.filter(
      (viewFieldId) =>
        !savedViewDraft.removedViewFieldIds.includes(viewFieldId),
    ),
    viewGroups: viewDraft.viewGroups.filter(
      (viewGroup) => !savedViewDraft.viewGroups.includes(viewGroup),
    ),
  };
};
