export function normalizeText(value: string | null | undefined): string {
  if (!value) return "";
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}\s]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function textIncludes(haystack: string, needle: string): boolean {
  const n = normalizeText(needle);
  if (!n) return false;
  return normalizeText(haystack).includes(n);
}

export function buildSearchText(row: Record<string, unknown>): string {
  return normalizeText(
    [
      row.ID,
      row.Description,
      row.Description_VN,
      row.Category
    ]
      .filter(Boolean)
      .join(" ")
  );
}
