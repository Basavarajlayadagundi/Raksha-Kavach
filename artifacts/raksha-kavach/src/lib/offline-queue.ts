export type QueuedAction =
  | { type: "COMPLETE_CHECKLIST"; payload: { sessionId: number; workerId?: number | null; gearItems: string[] } }
  | { type: "REPORT_INCIDENT"; payload: { description: string; location: string; severity: string; reportedBy?: string } }
  | { type: "SUBMIT_QUIZ"; payload: { questionId: number; selectedAnswer: string; workerId?: number | null } };

const QUEUE_KEY = "rk-offline-queue";

export function getQueue(): QueuedAction[] {
  try {
    return JSON.parse(localStorage.getItem(QUEUE_KEY) ?? "[]");
  } catch {
    return [];
  }
}

export function enqueue(action: QueuedAction) {
  const queue = getQueue();
  queue.push(action);
  localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
}

export function clearQueue() {
  localStorage.removeItem(QUEUE_KEY);
}

export function dequeue(): QueuedAction | undefined {
  const queue = getQueue();
  const item = queue.shift();
  localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
  return item;
}

export function queueLength(): number {
  return getQueue().length;
}
