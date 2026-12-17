/**
 * Better Auth needs an email on every user, so an account made with a username alone holds one
 * at the reserved .invalid domain, which no mail can ever reach, until a real one is verified.
 */
const PLACEHOLDER_DOMAIN = "no-email.invalid";

export function createPlaceholderEmail(): string {
  return `${crypto.randomUUID()}@${PLACEHOLDER_DOMAIN}`;
}

export function isPlaceholderEmail(email: string): boolean {
  return email.toLowerCase().endsWith(`@${PLACEHOLDER_DOMAIN}`);
}
