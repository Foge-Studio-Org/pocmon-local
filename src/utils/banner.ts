/** The screens that may show the ad. Every other screen, including any new one, has none. */
const AD_SCREENS = ['overview', 'transactions', 'goals', 'calendar', 'coach'];

/** Every reason to hide the ad, in one place. */
export function showsBanner(now: {
  screen: string;
  /** Loading, the first-time setup or a legal page is on instead of the screen. */
  covered: boolean;
  dialogOpen: boolean;
  keyboardOpen: boolean;
  /** Something typed in a form is not saved yet. */
  unsaved: boolean;
  online: boolean;
}): boolean {
  return AD_SCREENS.includes(now.screen) && !now.covered && !now.dialogOpen && !now.keyboardOpen && !now.unsaved && now.online;
}
