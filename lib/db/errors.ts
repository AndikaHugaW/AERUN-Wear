/** True jika error berasal dari pelanggaran unique constraint yang namanya memuat `constraint`. */
export function isUniqueViolation(error: unknown, constraint: string): boolean {
  const e = (error as { cause?: unknown })?.cause ?? error;
  return (
    typeof e === "object" &&
    e !== null &&
    (e as { code?: string }).code === "23505" &&
    String((e as { constraint?: string }).constraint ?? "").includes(constraint)
  );
}
