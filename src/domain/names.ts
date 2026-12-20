// Unit-01, Unit 01 and the old shortcode unit01 all identify the same unit.
export function normalizeName(value: string): string {
  return value.normalize("NFKC").toLowerCase().replace(/[\s._'-]/g, "");
}
