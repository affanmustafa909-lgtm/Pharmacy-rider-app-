export type LoginErrorLike = {
  message?: string;
  code?: string;
  status?: number;
};

export function isTransportFailureMessage(message: string): boolean {
  const lower = message.toLowerCase();
  return (
    lower.includes('network request failed') ||
    lower.includes('failed to connect') ||
    lower.includes('network error') ||
    lower.includes('api timeout') ||
    lower.includes('the internet connection appears to be offline')
  );
}

/** Map backend auth codes to exact rider-facing login messages. */
export function formatLoginError(error: unknown): string {
  const apiError = error as LoginErrorLike;
  const code = apiError?.code || '';
  if (code === 'USER_NOT_FOUND') return 'Account not found.';
  if (code === 'INVALID_CREDENTIALS') return 'Invalid credentials.';
  if (code === 'RIDER_PENDING') return 'Application pending approval.';
  if (code === 'RIDER_REJECTED') {
    return apiError.message?.trim() || 'Application rejected.';
  }
  if (code === 'RIDER_INACTIVE') return 'Account inactive.';
  if (code === 'ROLE_DENIED') return 'This app is for approved Hera riders only.';
  if (error instanceof Error && isTransportFailureMessage(error.message)) {
    return 'Could not reach the server. Check your connection and try again.';
  }
  return error instanceof Error ? error.message : 'Sign in failed';
}
