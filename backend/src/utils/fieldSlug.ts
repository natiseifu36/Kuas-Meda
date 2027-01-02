export const normalizeFieldSlug = (fieldName: string): string => {
  const normalized = fieldName.toLowerCase().normalize("NFKD").replace(/[\\u0300-\\u036f]/g, "").replace(/[^a-z0-9]/g, "");
  return normalized || "field";
};

export const createFieldSlug = (fieldName: string, fieldId: string, duplicate = false): string => {
  const base = normalizeFieldSlug(fieldName);
  return duplicate ? `${base}-${fieldId.slice(0, 8).toLowerCase()}` : base;
};
