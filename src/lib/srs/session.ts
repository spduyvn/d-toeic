/**
 * Hàng đợi của một phiên học. Từ mới hiện thẻ giới thiệu trước rồi mới hỏi. Trả lời sai thì từ
 * được hỏi lại sau vài câu (tối đa 2 lần mỗi phiên) bằng kiểu câu dễ hơn.
 */
export type SessionStep = { type: "intro"; wordId: string } | { type: "ask"; wordId: string; retry: number };

export const RETRY_GAP = 3;
export const MAX_RETRY = 2;

export function startSession(review: string[], fresh: string[]): SessionStep[] {
  const steps: SessionStep[] = [];
  // Xen kẽ: ôn 2 thẻ cũ rồi 1 từ mới, để phiên không dồn từ mới về cuối
  let r = 0;
  let f = 0;
  while (r < review.length || f < fresh.length) {
    for (let i = 0; i < 2 && r < review.length; i++) steps.push({ type: "ask", wordId: review[r++], retry: 0 });
    if (f < fresh.length) {
      const id = fresh[f++];
      steps.push({ type: "intro", wordId: id }, { type: "ask", wordId: id, retry: 0 });
    }
  }
  return steps;
}

/** Bỏ bước đầu (đã xong); trả lời sai thì chèn lại câu hỏi sau RETRY_GAP bước. */
export function advance(queue: SessionStep[], correct?: boolean): SessionStep[] {
  const [head, ...rest] = queue;
  if (!head || head.type !== "ask" || correct !== false || head.retry >= MAX_RETRY) return rest;
  const at = Math.min(RETRY_GAP, rest.length);
  return [...rest.slice(0, at), { type: "ask", wordId: head.wordId, retry: head.retry + 1 }, ...rest.slice(at)];
}
