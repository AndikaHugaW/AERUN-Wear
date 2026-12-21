function isViolation(error: unknown, code: string, constraint: string): boolean {
  const e = (error as { cause?: unknown })?.cause ?? error;
  return (
    typeof e === "object" &&
    e !== null &&
    (e as { code?: string }).code === code &&
    String((e as { constraint?: string }).constraint ?? "").includes(constraint)
  );
}

/** True jika error berasal dari pelanggaran unique constraint yang namanya memuat `constraint`. */
export const isUniqueViolation = (error: unknown, constraint: string) => isViolation(error, "23505", constraint);

/** True jika error berasal dari foreign key yang namanya memuat `constraint` (baris rujukannya tidak ada). */
export const isForeignKeyViolation = (error: unknown, constraint: string) => isViolation(error, "23503", constraint);
