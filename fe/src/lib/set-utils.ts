export function toggle<T extends string>(type: T, current: Set<T>) {
  const next = new Set(current)
  if (next.has(type)) next.delete(type)
  else next.add(type)
  return next
}
