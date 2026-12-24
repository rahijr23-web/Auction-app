# Firestore Security Specification

## 1. Data Invariants
1. **Default-Deny Baseline**: Every path not explicitly matched is denied (`allow read, write: if false`).
2. **Owner-Only PII & Archives**: A user document (`/users/{userId}`) and all nested auction archives (`/users/{userId}/auctions/{auctionId}` and its `/teams/{teamId}` and `/players/{playerId}` subcollections) may only be read or written by the verified Google user whose `request.auth.uid == userId` (`request.auth.token.email_verified == true`), or a verified bootstrapped admin.
3. **Master Gate Enforcement**: Child writes under `/teams/{teamId}` and `/players/{playerId}` verify the parent `/users/{userId}/auctions/{auctionId}` document exists and belongs to `userId` (`get(...)` / `exists(...)` or `existsAfter(...)` for atomic batches).
4. **Immutable Ownership & Timestamps**: `ownerId` / `uid`, `auctionId`, and `createdAt` cannot be modified after creation; `createdAt == request.time` on create and `updatedAt == request.time` on create/update.
5. **Strict Key & Length Bounds**: Every document enforces exact `keys().hasAll(...)` and `keys().hasOnly(...)` on create, `affectedKeys().hasOnly(...)` on update, numeric non-negativity, and `.size()` caps on every string and document ID (`^[a-zA-Z0-9_-]+$`, `<= 128`).

## 2. Dirty Dozen Attack Payloads (All Must Fail with PERMISSION_DENIED)
1. Unauthenticated read of `/users/u1`
2. Cross-user read of `/users/u2/auctions/a1` while signed in as `u1`
3. Unverified email write (`email_verified == false`) to `/users/u1`
4. Shadow field injection (`isAdmin: true`) on `/users/u1`
5. ID poisoning with oversized or invalid characters (`/users/u1/auctions/a..$bad`)
6. Forged `ownerId` (`ownerId: 'victim'`) inside `/users/u1/auctions/a1`
7. Client-forged past `createdAt` timestamp instead of `request.time`
8. Mutating immutable `createdAt` or `ownerId` on update of `/users/u1/auctions/a1`
9. Oversized `tournamentName` (> 120 chars) on `/users/u1/auctions/a1`
10. Negative `purseTotal` or `basePrice` on `/teams/{teamId}` or `/players/{playerId}`
11. Orphaned `/teams/t1` write referencing non-existent parent `auctionId`
12. Invalid player `status` (`"hacked"`) on `/players/p1`
