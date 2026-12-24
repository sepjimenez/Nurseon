export const MAINTENANCE_MESSAGE = 'Nurseon is under maintenance. Please try again later.';

export function isBackendOfflineError(error: unknown): boolean {
  if (error instanceof TypeError) return true;
  if (!(error instanceof Error)) return false;
  const msg = error.message.trim().toLowerCase();
  return (
    msg === 'failed to fetch' ||
    msg === 'load failed' ||
    msg === 'network request failed' ||
    msg.startsWith('networkerror when attempting to fetch') ||
    msg.includes('econnrefused')
  );
}

export function isMaintenanceStatus(status: number): boolean {
  return status === 502 || status === 503 || status === 504;
}

export function toFriendlyErrorMessage(error: unknown, fallback: string): string {
  if (isBackendOfflineError(error)) return MAINTENANCE_MESSAGE;
  return error instanceof Error ? error.message : fallback;
}
