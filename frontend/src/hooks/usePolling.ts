import { useEffect, useRef, useCallback } from 'react';
import { getStatus } from '../api/api';
import type { SubmissionStatus } from '../types';

interface UsePollingOptions {
  submissionId: string | null;
  onStatusChange: (status: SubmissionStatus, progress?: number) => void;
  onError: (err: Error) => void;
  enabled: boolean;
  intervalMs?: number;
}

/**
 * Polls GET /api/submissions/{id}/status every `intervalMs` ms (default 2000).
 * Stops automatically when status is 'done' or 'failed'.
 * Designed to be swappable for SSE with the same callback contract.
 */
export function usePolling({
  submissionId,
  onStatusChange,
  onError,
  enabled,
  intervalMs = 2000,
}: UsePollingOptions): void {
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const activeRef = useRef(false);

  const poll = useCallback(async () => {
    if (!submissionId || !activeRef.current) return;
    try {
      const res = await getStatus(submissionId);
      onStatusChange(res.status, res.progress);
      if (res.status === 'done' || res.status === 'failed') {
        activeRef.current = false;
        if (timerRef.current) clearInterval(timerRef.current);
      }
    } catch (err) {
      activeRef.current = false;
      if (timerRef.current) clearInterval(timerRef.current);
      onError(err instanceof Error ? err : new Error(String(err)));
    }
  }, [submissionId, onStatusChange, onError]);

  useEffect(() => {
    if (!enabled || !submissionId) return;
    activeRef.current = true;
    // Fire immediately then on interval
    poll();
    timerRef.current = setInterval(poll, intervalMs);
    return () => {
      activeRef.current = false;
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [enabled, submissionId, intervalMs, poll]);
}
