// Icons render at 14px or larger so they stay balanced with the 14/16px type scale.
export function iconSize(size: number) {
  return size < 14 ? 14 : size < 16 ? 16 : size
}
