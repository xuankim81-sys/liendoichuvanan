# Security Specification — Sổ Công tác Đội điện tử (Firebase Firestore)

## 1. Data Invariants
1. Default-deny catch-all rule (`match /{document=**} { allow read, write: if false; }`) sits at the top of `firestore.rules`.
2. Every user profile (`/users/{userId}`) is strictly owned by `request.auth.uid == userId` with verified email; self-assigning `role: 'ADMIN'` is forbidden on create/update.
3. Every workspace (`/workspaces/{workspaceId}`) is owned by `ownerId == request.auth.uid`; `ownerId` and `createdAt` are immutable after creation.
4. Every subcollection document under `/workspaces/{workspaceId}/chunks/{chunkKey}` and `/workspaces/{workspaceId}/assets/{assetKey}` uses the Master Gate pattern (`get()` on parent `/workspaces/{workspaceId}`) verifying the caller is the verified owner (or bootstrapped admin).
5. `chunkKey` and `assetKey` are strictly allowlisted enums matching `firebase-blueprint.json`.
6. Every string field carries explicit `.size()` boundaries; asset `dataUrl` is capped at `<= 380000` bytes to prevent DoS/1MB limit overflows.
7. All `createdAt` / `updatedAt` timestamps must strictly equal `request.time`.
8. No blanket `allow list` or `allow read: if isSignedIn()` rules exist; queries must match `resource.data.ownerId == request.auth.uid`.

## 2. Dirty Dozen Attack Payloads (All MUST Return PERMISSION_DENIED)
1. Unauthenticated read of `/workspaces/userA`
2. Unauthenticated write of `/workspaces/userA/chunks/organization`
3. User B reading User A's `/users/userA` profile
4. User A creating `/users/userA` with `{ role: "ADMIN" }` (privilege escalation)
5. User A updating `/users/userA` with shadow field `{ isVerified: true }`
6. User A creating `/workspaces/userA` with spoofed `ownerId: "userB"`
7. User A updating `/workspaces/userA` with modified immutable `ownerId` or `createdAt`
8. User A writing `/workspaces/userA/chunks/arbitrary_key` (not in allowlist)
9. User A writing `/workspaces/userA/assets/emblem` with `dataUrl` > 380000 characters
10. User A writing `/workspaces/userA/chunks/schoolInfo` with client-forged `updatedAt` != `request.time`
11. User A writing `/workspaces/userB/chunks/planning` (cross-tenant write)
12. User A listing `/workspaces` without `where('ownerId', '==', uid)` filter
