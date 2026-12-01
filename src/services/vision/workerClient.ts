/**
 * Zajednički "klijent" za Web Workere koji rade teške ML poslove (uklanjanje pozadine,
 * prepoznavanje odjeće). Protokol je isti za sve workere:
 *   glavna nit -> worker:  { id, ...podaci }
 *   worker -> glavna nit:  { id, type: 'progress', percent } | { id, type: 'done', result } | { id, type: 'error', message }
 * Worker se stvara lijeno, pri prvom korištenju.
 */

export type WorkerRequest<Payload extends object> = { id: number } & Payload;

export type WorkerReply<Result> =
  | { id: number; type: 'progress'; percent: number }
  | { id: number; type: 'done'; result: Result }
  | { id: number; type: 'error'; message: string };

interface Job<Result> {
  resolve: (result: Result) => void;
  reject: (error: Error) => void;
  onProgress?: (percent: number) => void;
}

export interface WorkerClient<Payload extends object, Result> {
  run(payload: Payload, onProgress?: (percent: number) => void): Promise<Result>;
}

/**
 * `createWorker` mora u sebi imati doslovni `new Worker(new URL('./x.worker.ts', import.meta.url), { type: 'module' })`
 * — samo tada ga Vite prepoznaje i ugrađuje u build.
 */
export function createWorkerClient<Payload extends object, Result>(createWorker: () => Worker): WorkerClient<Payload, Result> {
  let worker: Worker | null = null;
  let nextId = 1;
  const pending = new Map<number, Job<Result>>();

  function getWorker(): Worker {
    if (worker) return worker;
    const created = createWorker();
    created.onmessage = (event: MessageEvent<WorkerReply<Result>>) => {
      const reply = event.data;
      const job = pending.get(reply.id);
      if (!job) return;
      if (reply.type === 'progress') {
        job.onProgress?.(reply.percent);
        return;
      }
      pending.delete(reply.id);
      if (reply.type === 'done') job.resolve(reply.result);
      else job.reject(new Error(reply.message));
    };
    created.onerror = (event) => {
      for (const job of pending.values()) job.reject(new Error(event.message || 'Greška u workeru.'));
      pending.clear();
      worker = null; // sljedeći poziv pokreće novi worker
    };
    worker = created;
    return created;
  }

  return {
    run(payload, onProgress) {
      return new Promise<Result>((resolve, reject) => {
        const id = nextId++;
        pending.set(id, { resolve, reject, onProgress });
        const request: WorkerRequest<Payload> = { id, ...payload };
        getWorker().postMessage(request);
      });
    },
  };
}
