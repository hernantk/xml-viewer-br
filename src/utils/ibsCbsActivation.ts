export const SHOW_IBS_CBS_KEY = "xmlviewer-show-ibs-cbs";
export const IBS_CBS_AUTO_ACTIVATED_2027_KEY = "xmlviewer-ibs-cbs-auto-2027";
export const IBS_CBS_AUTO_ACTIVATION_YEAR = 2027;

/**
 * Returns true starting on 2027-01-01 00:00:00 (local calendar date),
 * when IBS/CBS display activates automatically for all users.
 */
export function isIbsCbsAutoActivationActive(now: Date = new Date()): boolean {
  return now.getFullYear() >= IBS_CBS_AUTO_ACTIVATION_YEAR;
}

/**
 * Returns milliseconds until 2027-01-01 00:00:00 (local time), or null if
 * the activation date has already passed.
 */
export function getMsUntilIbsCbsAutoActivation(now: Date = new Date()): number | null {
  if (isIbsCbsAutoActivationActive(now)) return null;
  const target = new Date(IBS_CBS_AUTO_ACTIVATION_YEAR, 0, 1, 0, 0, 0, 0);
  return Math.max(0, target.getTime() - now.getTime());
}

/**
 * Resolves the initial `showIbsCbs` value, applying the one-time automatic
 * activation starting 01/01/2027 while still allowing the user to turn it
 * off manually in 2027+ without it flipping back on next startup.
 */
export function resolveInitialShowIbsCbs(
  storage: Pick<Storage, "getItem" | "setItem"> = localStorage,
  now: Date = new Date(),
): { enabled: boolean; mutatedStorage: boolean } {
  try {
    const saved = storage.getItem(SHOW_IBS_CBS_KEY);
    const autoActivated = storage.getItem(IBS_CBS_AUTO_ACTIVATED_2027_KEY) === "1";

    if (isIbsCbsAutoActivationActive(now)) {
      if (!autoActivated) {
        storage.setItem(SHOW_IBS_CBS_KEY, "1");
        storage.setItem(IBS_CBS_AUTO_ACTIVATED_2027_KEY, "1");
        return { enabled: true, mutatedStorage: true };
      }
      if (saved === "0" || saved === "false") {
        return { enabled: false, mutatedStorage: false };
      }
      return { enabled: true, mutatedStorage: false };
    }

    if (saved === null || saved === "0" || saved === "false") {
      return { enabled: false, mutatedStorage: false };
    }
    return { enabled: true, mutatedStorage: false };
  } catch {
    return { enabled: isIbsCbsAutoActivationActive(now), mutatedStorage: false };
  }
}
