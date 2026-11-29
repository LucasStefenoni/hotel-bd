import { requestApi, type ApiResult } from './api.ts';
import type { Operation } from './operations.ts';

export type RequestState = { response: ApiResult | null; pending: boolean; error: string };
export const isLiveQuery = (operation: Operation) => operation.method === 'GET' && !operation.mutation;

// One timer and request per panel. Invalidate immediately when a filter changes,
// including during the debounce interval, so an older response cannot be shown.
export function createOperationRunner(operation: Operation, update: (state: RequestState) => void) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let controller: AbortController | undefined;
  let response: ApiResult | null = null;

  function cancel() {
    clearTimeout(timer);
    controller?.abort();
  }

  async function execute(values: Record<string, string>) {
    cancel();
    const active = new AbortController();
    controller = active;
    if (!isLiveQuery(operation)) response = null;
    update({ response, pending: true, error: '' });
    try {
      const result = await requestApi(operation, values, active.signal);
      if (active.signal.aborted) return;
      response = result;
      update({ response, pending: false, error: '' });
    } catch (failure) {
      if (active.signal.aborted) return;
      response = null;
      update({ response, pending: false, error: failure instanceof Error ? failure.message : 'Não foi possível concluir a solicitação.' });
    }
  }

  function schedule(values: Record<string, string>, valid: boolean, delay = 350) {
    if (!isLiveQuery(operation)) return;
    cancel();
    if (!valid) response = null;
    update({ response, pending: valid, error: '' });
    if (valid) timer = setTimeout(() => { void execute(values); }, delay);
  }

  return { execute, schedule, cancel };
}
