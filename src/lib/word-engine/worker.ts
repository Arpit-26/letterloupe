import { createWordEngineCore } from './engine-core';
import type { WorkerRequest, WorkerResponse } from './types';

interface WorkerScope {
  addEventListener: (
    type: 'message',
    listener: (event: MessageEvent<WorkerRequest>) => void
  ) => void;
  postMessage: (message: WorkerResponse) => void;
}

const workerScope = self as unknown as WorkerScope;

async function fetchWordFile(length: number): Promise<string | null> {
  const res = await fetch(`/words/${length}.txt`);
  if (!res.ok) {
    if (res.status === 404) return null;
    throw new Error(`Failed to fetch word list for length ${length}: HTTP ${res.status}`);
  }
  return res.text();
}

const core = createWordEngineCore(fetchWordFile);

workerScope.addEventListener('message', async (event: MessageEvent<WorkerRequest>) => {
  const req = event.data;
  try {
    const result = await core.handleRequest(req);
    const response: WorkerResponse = {
      id: req.id,
      ok: true,
      ...result,
    } as WorkerResponse;
    workerScope.postMessage(response);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Word engine error';
    const response: WorkerResponse = {
      id: req.id,
      ok: false,
      error: message,
    };
    workerScope.postMessage(response);
  }
});
