/** Tells the open Call Plan screens that the Call Plan tab icon was pressed. */
const listeners = new Set<() => void>();

export function onCallPlanTabPressed(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function emitCallPlanTabPressed(): void {
  Array.from(listeners).forEach(listener => listener());
}
