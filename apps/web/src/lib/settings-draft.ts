// Draft lifecycle for the settings modal.
//
// The modal stays mounted while closed, so its local draft has to be
// reset from the saved settings when it reopens. Otherwise a change
// that was closed without saving (for example a locale switch) is
// still shown next time, even though it was never saved.

/**
 * Returns the draft the modal should show for an open-state change.
 * Reopening (closed -> open) starts again from the saved settings.
 * Every other transition keeps the current draft, so edits made
 * while the modal is open are never clobbered.
 */
export function nextSettingsDraft<T>(
    wasOpen: boolean,
    isOpen: boolean,
    savedSettings: T,
    localSettings: T,
): T {
    return isOpen && !wasOpen ? savedSettings : localSettings;
}
