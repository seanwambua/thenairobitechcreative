/**
 * Thrown when the database schema has not been provisioned yet, so UI layers can
 * show setup guidance instead of a generic failure.
 */
export class DbUninitializedError extends Error {
  constructor(message = 'The database has not been initialized.') {
    super(message);
    this.name = 'DbUninitializedError';
  }
}
