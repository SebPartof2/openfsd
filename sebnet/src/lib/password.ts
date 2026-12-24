// The rules openfsd enforces, checked here first so the message can be specific.
export const PASSWORD_HINT = "At least 8 characters, without colons.";

export function passwordProblem(password: string): string | null {
  if (password.length < 8) return "Use at least 8 characters.";
  if (new TextEncoder().encode(password).length > 72) return "That password is too long. Use 72 characters or fewer.";
  if (password.includes(":")) return "Passwords can't contain a colon (:).";
  return null;
}
