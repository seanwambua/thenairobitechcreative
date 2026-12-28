/** Application roles; ADMIN unlocks the dashboard and every admin-guarded action. */
export enum Role {
  USER = 'USER',
  ADMIN = 'ADMIN',
}

/**
 * Account approval states. Mirrors the Prisma `UserStatus` enum (generated
 * client) so pure helpers can reason about status without importing Prisma.
 * Keep the two in sync: PENDING → APPROVED | REJECTED.
 */
export enum UserStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}
