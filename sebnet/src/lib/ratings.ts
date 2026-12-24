const NAMES = [
  "Inactive", "Suspended", "Observer", "Student 1", "Student 2", "Student 3", "Controller 1", "Controller 2",
  "Controller 3", "Instructor 1", "Instructor 2", "Instructor 3", "Supervisor", "Administrator",
];
const LOWEST = -1; // openfsd's network ratings start at Inactive (-1)

/** Every network rating, lowest first. */
export const RATINGS = NAMES.map((name, i) => ({ level: i + LOWEST, name }));

export const OBSERVER = 1;
export const SUPERVISOR = 11;

export const ratingName = (level: number) => NAMES[level - LOWEST] ?? "Unknown";

export const displayName = (cid: number, firstName?: string, lastName?: string) =>
  [firstName, lastName].filter(Boolean).join(" ") || `CID ${cid}`;
