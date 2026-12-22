/**
 * The name we put after "Hey,". Registration used to store the email prefix
 * when no display name was given, which produced greetings like
 * "Hey, qa-j-desktop-1795". Missing names, and prefixes that look generated
 * rather than chosen, are treated as no name so the UI can say "Hey there".
 */
export function givenNameForGreeting(
  displayName: string | null | undefined,
  email?: string | null,
): string {
  const name = displayName?.trim() ?? '';
  if (!name) return '';
  const local = email?.split('@')[0]?.trim();
  if (local && name.toLowerCase() === local.toLowerCase() && looksGeneratedLocal(local)) {
    return '';
  }
  return name.split(/\s+/)[0] ?? '';
}

/** Email local-parts that were almost certainly not typed as a given name. */
function looksGeneratedLocal(local: string): boolean {
  return /[0-9.+_]/.test(local) || local.length > 24;
}

export function heyGreeting(
  displayName: string | null | undefined,
  email?: string | null,
): string {
  const given = givenNameForGreeting(displayName, email);
  return given ? `Hey, ${given}` : 'Hey there';
}

/** Fallback label on profile surfaces when no real name is available. */
export const FALLBACK_PROFILE_NAME = 'AquaZeroFit member';

/**
 * Name shown on profile surfaces (the Settings header). Empty names and
 * generated email-prefix names fall back to the generic label. A real name
 * is kept in full, including a short alphabetic name that happens to match
 * the email local-part (for example Ada / ada@).
 */
export function visibleProfileName(
  displayName: string | null | undefined,
  email: string | null | undefined,
  fallback = FALLBACK_PROFILE_NAME,
): string {
  const name = displayName?.trim() ?? '';
  if (!givenNameForGreeting(displayName, email)) return fallback;
  return name;
}
