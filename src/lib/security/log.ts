/**
 * Safe error summary for server logs.
 *
 * Never pass raw error objects (or user input) to console.*: Prisma errors
 * can embed query arguments (emails, hashes, comment bodies) in `message` /
 * `meta`, and Auth.js errors can carry credential metadata. Log only the
 * error name and machine code instead.
 */
export function describeError(error: unknown): { name: string; code?: string } {
  if (error instanceof Error) {
    const code = (error as { code?: unknown }).code;
    return typeof code === 'string'
      ? { name: error.name, code }
      : { name: error.name };
  }
  return { name: typeof error };
}
