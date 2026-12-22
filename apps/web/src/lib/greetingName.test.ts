import { describe, expect, it } from 'vitest';
import { FALLBACK_PROFILE_NAME, givenNameForGreeting, heyGreeting, visibleProfileName } from './greetingName';

describe('givenNameForGreeting', () => {
  it('uses the first word of a real display name', () => {
    expect(givenNameForGreeting('Sam Rivers', 'sam@example.com')).toBe('Sam');
  });

  it('returns empty when there is no display name', () => {
    expect(givenNameForGreeting('', 'qa-j-desktop-1795@example.com')).toBe('');
    expect(givenNameForGreeting(null, 'ada@example.com')).toBe('');
    expect(givenNameForGreeting(undefined)).toBe('');
  });

  it('does not greet with a generated email prefix stored as the display name', () => {
    expect(givenNameForGreeting('qa-j-desktop-1795', 'qa-j-desktop-1795@example.com')).toBe('');
  });

  it('still greets a short alphabetic name even if it matches the email prefix', () => {
    expect(givenNameForGreeting('Ada', 'ada@example.com')).toBe('Ada');
  });
});

describe('heyGreeting', () => {
  it('says Hey there when no real given name is available', () => {
    expect(heyGreeting('qa-j-desktop-1795', 'qa-j-desktop-1795@example.com')).toBe('Hey there');
    expect(heyGreeting('')).toBe('Hey there');
  });

  it('keeps a real first name', () => {
    expect(heyGreeting('Sam Rivers', 'sam@example.com')).toBe('Hey, Sam');
  });
});

describe('visibleProfileName', () => {
  it('keeps a full real name', () => {
    expect(visibleProfileName('Sam Rivers', 'sam@example.com')).toBe('Sam Rivers');
  });

  it('keeps a short alphabetic name that matches the email prefix', () => {
    expect(visibleProfileName('Ada', 'ada@example.com')).toBe('Ada');
  });

  it('does not use an empty name or a generated email prefix', () => {
    expect(visibleProfileName('', 'tundji+qa1129@mail.grokbot.com')).toBe(FALLBACK_PROFILE_NAME);
    expect(visibleProfileName(null, 'tundji+qa1129@mail.grokbot.com')).toBe(FALLBACK_PROFILE_NAME);
    expect(visibleProfileName('tundji+qa1129', 'tundji+qa1129@mail.grokbot.com')).toBe(
      FALLBACK_PROFILE_NAME,
    );
    expect(visibleProfileName('qa-j-desktop-1795', 'qa-j-desktop-1795@example.com')).toBe(
      FALLBACK_PROFILE_NAME,
    );
  });
});
