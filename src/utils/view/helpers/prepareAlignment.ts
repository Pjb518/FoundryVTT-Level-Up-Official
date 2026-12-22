
export function prepareAlignment(data: any): string[] {
  const alignments = data.system.traits.alignment?.sort((a, b) =>
    a.toLowerCase().localeCompare(b.toLowerCase()),
  );

  return alignments.map((type) =>
    _loc(CONFIG.A5E.alignments[type] ?? type),
  );
}
