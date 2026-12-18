# CareerLift Security Specification (Phase 0)

## 1. Data Invariants
1. **PII Isolation**: `/users/{userId}` contains `email` and academic PII and is readable only by the owner (`request.auth.uid == userId`) or a verified administrator.
2. **No Self-Assigned Roles**: On `/users/{userId}` creation, `role` must strictly equal `'student'` and `status` must strictly equal `'active'`. Users cannot promote themselves to `'admin'` or unsuspend themselves.
3. **Owner-Scoped Subcollections**: All personal learning artifacts (`resources`, `skills`, `roadmapWeeks`, `dailyTasks`, `projects`, `opportunityTrackers`, `mentorMessages`) must enforce `ownerId == request.auth.uid` and `userId == request.auth.uid`.
4. **Public Portfolio Privacy Gate**: `/publicPortfolios/{slug}` is publicly readable only when `resource.data.isPublic == true`; private portfolios (`isPublic == false`) are readable only by `ownerId == request.auth.uid` or admin.
5. **Atomic Community Likes**: Creating or deleting `/communityPosts/{postId}/likes/{userId}` requires atomic batch synchronization with `likesCount` on `/communityPosts/{postId}` via `getAfter`.
6. **Admin-Only Catalog & Moderation**: Writing `/opportunities/{opportunityId}` and `/admins/{userId}`, resolving `/moderationReports/{reportId}`, and approving `/resourceReviews/{reviewId}` require `isAdmin()`.
7. **Temporal & Structural Integrity**: All `createdAt` / `updatedAt` timestamps must equal `request.time`, all document IDs must pass `isValidId()`, and all strings/arrays must enforce strict `.size()` upper bounds.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Role Self-Escalation**: `POST /users/u1` with `{ role: "admin", ... }` by non-admin -> `PERMISSION_DENIED`.
2. **Shadow Field Injection**: `POST /users/u1/resources/r1` with `{ ..., isVerifiedOfficial: true }` -> `PERMISSION_DENIED`.
3. **Cross-Tenant Read**: `GET /users/u2/resources/r1` signed in as `u1` -> `PERMISSION_DENIED`.
4. **Unverified Email Spoof**: Write with `email: "venkatasivatharun33@gmail.com"` when `email_verified == false` -> `PERMISSION_DENIED`.
5. **Private Portfolio Leak**: `GET /publicPortfolios/alice-dev` when `isPublic == false` by unauthenticated or non-owner user -> `PERMISSION_DENIED`.
6. **Client Timestamp Forgery**: `POST /communityPosts/p1` with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time` -> `PERMISSION_DENIED`.
7. **ID Poisoning**: Write to `/communityPosts/../../../../etc/passwd` or 500-char ID -> `PERMISSION_DENIED`.
8. **Orphaned Like Desync**: Creating `/communityPosts/p1/likes/u1` without atomically incrementing `/communityPosts/p1.likesCount` -> `PERMISSION_DENIED`.
9. **Blanket List Scraping**: `LIST /users` or `LIST /moderationReports` by non-admin student -> `PERMISSION_DENIED`.
10. **Community Post Author Hijack**: `POST /communityPosts/p1` with `authorId: "other_user"` -> `PERMISSION_DENIED`.
11. **Terminal Moderation Bypass**: Student updating `/moderationReports/rep1` from `open` to `resolved` -> `PERMISSION_DENIED`.
12. **Array Exhaustion**: Sending 100 items in `careerInterests` or `skills` array on portfolio/profile -> `PERMISSION_DENIED`.
