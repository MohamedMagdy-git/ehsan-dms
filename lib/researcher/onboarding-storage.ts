const RESEARCHER_ONBOARDING_KEY = 'ehsan_researcher_onboarding_seen_v1';

export function hasSeenResearcherOnboarding(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(RESEARCHER_ONBOARDING_KEY) === 'true';
  } catch {
    return false;
  }
}

export function markResearcherOnboardingSeen(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(RESEARCHER_ONBOARDING_KEY, 'true');
  } catch {
    // Ignore restricted storage environments gracefully
  }
}
