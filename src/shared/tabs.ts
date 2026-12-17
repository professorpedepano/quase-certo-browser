/** Reorder without mutating the source array or switching the active tab. */
export function reorderTabs<T extends { id: string }>(tabs: T[], sourceId: string, targetId: string, position: "before" | "after"): T[] {
  if (sourceId === targetId || !tabs.some(t => t.id === targetId)) return tabs;
  const source = tabs.find(t => t.id === sourceId);
  if (!source) return tabs;
  const next = tabs.filter(t => t.id !== sourceId);
  const index = next.findIndex(t => t.id === targetId);
  next.splice(index + (position === "after" ? 1 : 0), 0, source);
  return next;
}
