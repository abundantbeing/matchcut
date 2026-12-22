export type Take = { pointer: { t: number; x: number; y: number; down?: boolean }[]; marks?: { t: number; label: string }[] };
export const TAKES: Record<string, Take> = {};
