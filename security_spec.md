# StudyExams Firestore Security Specification

## 1. Data Invariants
1. **Strict Ownership**: A `UserProfile` at `/users/{userId}` can only be read or mutated by the authenticated, email-verified user whose `request.auth.uid == userId`. Collection listing of `/users` is strictly forbidden.
2. **Master Gate**: Every `GameProgress` document at `/users/{userId}/gameProgress/{gameId}` requires a valid parent `/users/{userId}` document whose `uid == request.auth.uid`.
3. **No Ghost Fields**: `create` enforces exact key sets (`hasAll` + `hasOnly`), and `update` uses action-scoped `affectedKeys().hasOnly(...)` combined with full `isValid*` schema validation.
4. **Immutable Ownership & Creation Time**: `uid`, `gameId`, and `createdAt` cannot be modified after creation. `createdAt` and `updatedAt` must equal `request.time`.
5. **Bounded Arrays & Strings**: `favorites` is capped at 200 items, `recentIds` at 12 items, `checkpointNote` at 500 chars, `playMinutes` and `sessionsCount` in `[0, 100000]`.

## 2. Dirty Dozen Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Unauthenticated Create**: Unauthenticated user writing `/users/attacker` -> Denied by `isVerifiedOwner`.
2. **Unverified Email Spoof**: Authenticated user with `email_verified: false` writing `/users/u1` -> Denied by `request.auth.token.email_verified == true`.
3. **Cross-User Profile Read**: User `u2` calling `get` on `/users/u1` -> Denied by `isOwner(userId)`.
4. **User Directory Scrape**: User `u2` calling `list` on `/users` -> Denied (no `allow list` rule on `/users`).
5. **UID Spoofing on Create**: User `u1` creating `/users/u1` with `uid: "u2"` -> Denied by `data.uid == request.auth.uid`.
6. **Shadow Admin Field Injection**: User `u1` creating `/users/u1` with extra field `isAdmin: true` -> Denied by `keys().hasOnly(...)`.
7. **Orphaned GameProgress Write**: Creating `/users/u1/gameProgress/g1` before `/users/u1` exists -> Denied by `exists(/databases/.../users/$(userId))`.
8. **ID Poisoning Path**: Creating `/users/u1/gameProgress/bad$id/extra` or 200-char ID -> Denied by `isValidId(gameId)`.
9. **Client Timestamp Forgery**: Creating/updating `GameProgress` with client `Date` instead of `serverTimestamp()` -> Denied by `incoming().updatedAt == request.time`.
10. **GameId Mutation on Update**: Updating `/users/u1/gameProgress/g1` to change `gameId` to `"g2"` -> Denied by `incoming().gameId == existing().gameId` and `affectedKeys().hasOnly(...)`.
11. **Oversized Array Exhaustion**: Updating `/users/u1` with 250 `favorites` -> Denied by `data.favorites.size() <= 200`.
12. **Value Poisoning on Status**: Updating `GameProgress.status` to `"hacked"` or `playMinutes` to `-99` -> Denied by `isValidGameProgress()`.
