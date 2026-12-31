/** Keeps an answer for a while and gives everyone who asks meanwhile the same one. A failure is never kept */
export function remembered<T>(load: () => Promise<T>, ms: number) {
  let kept: { at: number; answer: Promise<T> } | null = null
  const keep = (answer: Promise<T>): Promise<T> => {
    const mine = { at: Date.now(), answer }
    kept = mine
    answer.catch(() => {
      if (kept === mine) kept = null
    })
    return answer
  }
  return {
    get: (): Promise<T> => (kept && Date.now() - kept.at < ms ? kept.answer : keep(load())),
    /** Something newer than what is kept */
    keep: (value: T): void => void keep(Promise.resolve(value)),
  }
}
