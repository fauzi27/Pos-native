# Security Specification — ISZI POS Firestore (`posnative2026`)

## 1. Data Invariants
1. **Tenant Isolation**: Every shop root `/shops/{shopId}` is keyed by the verified Firebase Auth `uid` (`shopId == request.auth.uid`). No authenticated user may read or write another user's shop, menu, stock, customer debt, or staff records.
2. **Master Gate Relational Integrity**: Every subcollection (`categories`, `menus`, `transactions`, `staff`) verifies that parent `/shops/{shopId}` exists and `get(...).data.ownerId == request.auth.uid` on single-doc operations, and carries immutable `ownerId == request.auth.uid` on `list` queries (`resource.data.ownerId == request.auth.uid`).
3. **Verified Identity**: All writes require `request.auth != null` and `request.auth.token.email_verified == true`.
4. **Immutable Ownership & Creation Timestamps**: `ownerId` and `createdAt` cannot change after creation; `createdAt == request.time` on create and `updatedAt == request.time` on create/update.
5. **Strict Payload Boundaries**: Every entity enforces `hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` action gates on update, `.size()` limits on all strings and bounded arrays (`items` max 100), and regex ID hardening (`^[a-zA-Z0-9_\-]+$`, max 128 chars).

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Cross-Tenant Read**: User B (`uid: "userB"`) attempts `get(/shops/userA)` → `PERMISSION_DENIED`.
2. **Identity Spoofing on Create**: User B attempts `create /shops/userB` with `ownerId: "userA"` → `PERMISSION_DENIED`.
3. **Unverified Email Write**: User with `email_verified: false` attempts `create /shops/userA/menus/m1` → `PERMISSION_DENIED`.
4. **Shadow / Ghost Field Injection**: Owner creates menu with extra `isAdmin: true` field → `PERMISSION_DENIED` (`hasOnly` rejects).
5. **Value Poisoning (Type Mismatch)**: Owner updates menu `price: "gratis"` (string instead of number) → `PERMISSION_DENIED`.
6. **Resource Exhaustion / 1MB String**: Owner sets `buyer` to a 500-char string (`> 120`) or `menuId` with invalid characters `../hack` → `PERMISSION_DENIED`.
7. **Immutable Timestamp Tampering**: Owner sends client-forged `createdAt: 1700000000` instead of `serverTimestamp()` (`request.time`) → `PERMISSION_DENIED`.
8. **Owner Reassignment on Update**: Owner attempts `update /shops/userA/menus/m1` changing `ownerId: "userB"` → `PERMISSION_DENIED`.
9. **Blanket List Scraping**: User B runs `getDocs(collection(db, 'shops/userA/transactions'))` without matching `ownerId == userB` → `PERMISSION_DENIED`.
10. **Invalid Enum Injection**: Transaction created with `method: "CRYPTO"` instead of `TUNAI | QRIS | HUTANG` → `PERMISSION_DENIED`.
11. **Unbounded Cart Array Flood**: Transaction created with `items: []` (0 items) or `items.size() > 100` → `PERMISSION_DENIED`.
12. **Orphan Subcollection Write**: User attempts to write `/shops/userA/menus/m1` when parent `/shops/userA` does not exist → `PERMISSION_DENIED` (Master Gate `exists` fails).
