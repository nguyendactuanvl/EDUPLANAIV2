# Security Spec — Live QR Classroom (Hardened Firestore)

## 1. Security Model
- **Teacher (Authenticated via Google Sign-In)**: Owns each room via immutable `hostUid == request.auth.uid`. Only the room owner can create, update, delete, and list room participants/submissions.
- **Students (Zero Login via QR)**: Can read the single public room document by its QR code (`allow list: if false`), join an **active and non-expired** room, and create/update their own deterministic submission slots (`${activityId}_${studentId}` / `_0.._4`). Students **cannot** list classmates, list other students' answers/photos, modify room controls, or delete any document.
- **Daily Expiration (Server-Enforced)**: Every room, participant, and submission requires a mandatory immutable `expiresAt` timestamp bounded to `<= request.time + 25h` and matching the parent room's `expiresAt`. After `request.time >= expiresAt`, Firestore denies all room updates, joins, and submissions automatically. Ending a class purges all participants, submissions (including photos), and the room document immediately.

## 2. Verified Threat Mitigation Matrix
1. **Listing all rooms** (`getDocs(collection(db, 'liveRooms'))`) -> DENIED (`allow list: if false`).
2. **Unauthenticated room creation / spoofing `hostUid`** -> DENIED (`isSignedIn()` and `incoming().hostUid == request.auth.uid`).
3. **Student or attacker updating/deleting teacher's room** -> DENIED (`isRoomHostDoc(existing())`).
4. **Student scraping classmate roster or submissions/photos** -> DENIED (`allow list` requires `isRoomHost(roomCode)`).
5. **Student deleting another student's participant or submission** -> DENIED (`allow delete` requires `isRoomHost(roomCode)`).
6. **Writing to a closed or daily-expired room** -> DENIED (`status == 'active' && request.time < expiresAt`).
7. **Extending child document TTL beyond parent room** -> DENIED (`incoming().expiresAt == getParentRoom(roomCode).data.expiresAt`).
8. **Shadow/ghost fields or oversized payloads** (`photoDataUrl > 650000`, `choices > 4`) -> DENIED (`hasOnly` + strict bounds).
9. **Client-forged timestamps** (`createdAt`, `updatedAt`, `joinedAt`, `lastSeenAt`) -> DENIED (`== request.time`).
10. **Submitting to a locked or mismatched activity** -> DENIED (Master Gate checks `activity.id`, `activity.type`, `activity.locked == false`).
