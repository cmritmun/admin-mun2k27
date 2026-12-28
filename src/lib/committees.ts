export const COMMITTEES = [
  "DISEC",
  "UNHRC",
  "AIPPM",
  "IP",
  "UNCSW",
] as const;

export type CommitteeCode = (typeof COMMITTEES)[number];

export const COMMITTEE_FULL_NAMES: Record<CommitteeCode, string> = {
  DISEC: "Disarmament and International Security Committee",
  UNHRC: "United Nations Human Rights Council",
  AIPPM: "All India Political Parties Meet",
  IP: "International Press",
  UNCSW: "United Nations Commission on the Status of Women",
};

export function getCommitteeFullName(code: string | null | undefined): string {
  if (!code) return "To be assigned";
  const upper = code.trim().toUpperCase() as CommitteeCode;
  return COMMITTEE_FULL_NAMES[upper] ?? code;
}

export function isCommitteeCode(value: string): value is CommitteeCode {
  return (COMMITTEES as readonly string[]).includes(value);
}
