export function checkFeatureAccess(activeSubscriptionsOrCandidate: any, featureName: string): boolean {
  if (!activeSubscriptionsOrCandidate) return false;

  // Support candidate object directly
  if (typeof activeSubscriptionsOrCandidate === 'object' && !Array.isArray(activeSubscriptionsOrCandidate)) {
    const cand = activeSubscriptionsOrCandidate;
    const hasJobFairPass = Boolean(
      cand.megaJobFairRegistered ||
      cand.hasJobFairPass ||
      (Array.isArray(cand.megaJobFairRegistrations) && cand.megaJobFairRegistrations.length > 0)
    );

    if ((featureName === 'resume' || featureName === 'dynamic_resume') && (cand.hasResumePackage || hasJobFairPass)) return true;
    if (featureName === 'portfolio' && (cand.hasPortfolioPackage || hasJobFairPass)) return true;
    if ((featureName === 'hr_contacts' || featureName === 'enrollment_package') && Boolean(cand.hasHrContactPackage)) return true;
    // AI Mock Interview requires an explicit active subscription/package and cannot be bypassed via job fair pass
    if (featureName === 'ai_mock_interview') {
      if (Array.isArray(cand.subscriptions)) {
        return checkFeatureAccess(cand.subscriptions, featureName);
      }
      return false;
    }

    if (Array.isArray(cand.subscriptions)) {
      return checkFeatureAccess(cand.subscriptions, featureName);
    }
    return false;
  }

  const activeSubscriptions = activeSubscriptionsOrCandidate;
  if (!Array.isArray(activeSubscriptions)) return false;

  for (const sub of activeSubscriptions) {
    try {
      const feats = JSON.parse(sub.features || '[]');

      // 1. Check specific __FEAT__ token with expiry/usage limits
      const featToken = feats.find((f: string) => f.startsWith(`__FEAT__:${featureName}:`));
      if (featToken) {
        const parts = featToken.split(':');
        let expiry = 0;
        let attempts = 0;
        let used = 0;
        parts.forEach((p: string) => {
          if (p.startsWith('expiry=')) expiry = Number(p.split('=')[1]);
          if (p.startsWith('attempts=')) attempts = Number(p.split('=')[1]);
          if (p.startsWith('used=')) used = Number(p.split('=')[1]);
        });

        // If it's a feature without attempts (like portfolio, dynamic_resume), attempts will be 0.
        // In that case, we only check expiry.
        const hasAttemptsLimit = parts.some((p: string) => p.startsWith('attempts='));
        const subExpiry = sub.expiresAt ? new Date(sub.expiresAt).getTime() : 0;
        const effectiveExpiry = Math.max(expiry, subExpiry);

        if (Date.now() < effectiveExpiry) {
          if (!hasAttemptsLimit || used < attempts) {
            return true;
          }
        }
      } else {
        // 2. Legacy __FOCUS__ token support (never let __FOCUS__:all unlock hr_contacts / enrollment_package)
        if (
          feats.includes(`__FOCUS__:${featureName}`) ||
          (feats.includes('__FOCUS__:all') && featureName !== 'hr_contacts' && featureName !== 'enrollment_package')
        ) {
          return true;
        }
      }
    } catch { }
  }

  return false;
}
