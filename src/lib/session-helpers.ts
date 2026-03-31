
/**
 * Flag to prevent multiple session expired modals
 */
let sessionExpiredTriggered = false;
let lastTriggerTime = 0;
const TRIGGER_COOLDOWN = 10000; // 10 seconds cooldown between triggers

/**
 * Triggers the session expired modal (only once with cooldown)
 * Call this whenever a 401 error is detected
 */
export function triggerSessionExpired(from?: string) {
  const now = Date.now();
  
  // ✅ Prevent duplicate triggers within cooldown period
  if (sessionExpiredTriggered || (now - lastTriggerTime) < TRIGGER_COOLDOWN) {
 
    return;
  }

  
  sessionExpiredTriggered = true;
  lastTriggerTime = now;
  
  window.dispatchEvent(
    new CustomEvent("show-session-expired-modal", {
      detail: { 
        from, 
        timestamp: now 
      },
    })
  );

  // ✅ Reset flag after 30 seconds (longer timeout)
  setTimeout(() => {
    sessionExpiredTriggered = false;
  }, 30000);
}

/**
 * Reset the session expired flag (call after successful re-login)
 */
export function resetSessionExpiredFlag() {
 
  sessionExpiredTriggered = false;
  lastTriggerTime = 0;
}

/**
 * Check if session expired modal is currently active
 */
export function isSessionExpiredModalActive(): boolean {
  return sessionExpiredTriggered;
}









