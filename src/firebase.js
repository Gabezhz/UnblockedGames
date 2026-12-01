import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

let app = null;
export let db = null;
export let auth = null;
let googleProvider = null;

try {
  app = initializeApp(firebaseConfig);
  db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
  auth = getAuth(app);
  googleProvider = new GoogleAuthProvider();
  googleProvider.setCustomParameters({ prompt: 'select_account' });
} catch (error) {
  console.error('Firebase initialization warning:', error);
}

export const OperationType = Object.freeze({
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write',
});

const VALID_ID_RE = /^[a-zA-Z0-9_\-]+$/;
const VALID_STATUSES = new Set(['playing', 'completed', 'paused', 'wishlist']);

export function handleFirestoreError(error, operationType, path) {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid || null,
      email: auth?.currentUser?.email || null,
      emailVerified: auth?.currentUser?.emailVerified ?? null,
      isAnonymous: auth?.currentUser?.isAnonymous ?? null,
      tenantId: auth?.currentUser?.tenantId || null,
      providerInfo:
        auth?.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  if (!db) return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
testConnection();

function sanitizeIdList(items, maxLen) {
  const out = [];
  const seen = new Set();
  for (const item of items || []) {
    const str = String(item || '').trim();
    if (!str || str.length > 128 || !VALID_ID_RE.test(str) || seen.has(str)) continue;
    seen.add(str);
    out.push(str);
    if (out.length >= maxLen) break;
  }
  return out;
}

function clampString(val, maxLen) {
  return String(val ?? '').trim().slice(0, maxLen);
}

function clampNumber(val, minVal, maxVal) {
  const n = Number(val);
  if (!Number.isFinite(n)) return minVal;
  return Math.min(maxVal, Math.max(minVal, Math.round(n)));
}

export function subscribeAuth(callback) {
  if (!auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
}

export async function signInWithGoogle() {
  if (!auth || !googleProvider) {
    throw new Error('Authentication is unavailable in this browser privacy mode.');
  }
  return signInWithPopup(auth, googleProvider);
}

export async function signOutAccount() {
  if (!auth) return;
  return signOut(auth);
}

export async function ensureUserProfile(user, localFavorites = [], localRecent = []) {
  if (!db || !user?.uid) return null;
  const userPath = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);

  let snap;
  try {
    snap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  if (!snap.exists()) {
    const defaultName = clampString(user.displayName || user.email?.split('@')[0] || 'Student', 48) || 'Student';
    const payload = {
      uid: user.uid,
      displayName: defaultName,
      studyGoal: 'Stay consistent and take smart breaks.',
      favorites: sanitizeIdList(localFavorites, 200),
      recentIds: sanitizeIdList(localRecent, 12),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(userRef, payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, userPath);
    }
    return payload;
  }

  return snap.data();
}

export function subscribeUserProfile(uid, onData) {
  if (!db || !uid) return () => {};
  const userPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);
  return onSnapshot(
    userRef,
    (snap) => {
      onData(snap.exists() ? snap.data() : null);
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, userPath);
    }
  );
}

export function subscribeGameProgressList(uid, onData) {
  if (!db || !uid) return () => {};
  const listPath = `users/${uid}/gameProgress`;
  const q = query(collection(db, 'users', uid, 'gameProgress'), where('uid', '==', uid));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = [];
      snapshot.forEach((docSnap) => {
        items.push(docSnap.data());
      });
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, listPath);
    }
  );
}

export async function updateUserProfileInfo(uid, { displayName, studyGoal }) {
  if (!db || !uid) throw new Error('Cloud database unavailable.');
  const userPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);
  const safeName = clampString(displayName, 48) || 'Student';
  const safeGoal = clampString(studyGoal, 80);

  try {
    await updateDoc(userRef, {
      displayName: safeName,
      studyGoal: safeGoal,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export async function syncUserLibraryLists(uid, favorites, recentIds) {
  if (!db || !uid) return;
  const userPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);
  try {
    await updateDoc(userRef, {
      favorites: sanitizeIdList(favorites, 200),
      recentIds: sanitizeIdList(recentIds, 12),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export async function saveCloudGameProgress(uid, game, progressInput, existingEntry = null) {
  if (!db) throw new Error('Cloud database unavailable.');
  if (!uid || !game?.id || !VALID_ID_RE.test(game.id)) {
    throw new Error('Invalid user or game identifier for cloud save.');
  }

  const docPath = `users/${uid}/gameProgress/${game.id}`;
  const progressRef = doc(db, 'users', uid, 'gameProgress', game.id);

  const safeStatus = VALID_STATUSES.has(progressInput.status) ? progressInput.status : 'playing';
  const safeTitle = clampString(game.title, 120) || 'Untitled Game';
  const safeLevel = clampString(progressInput.level, 64);
  const safeScore = clampString(progressInput.bestScore, 48);
  const safeNote = clampString(progressInput.checkpointNote, 500);
  const safeMinutes = clampNumber(progressInput.playMinutes, 0, 100000);
  const safeSessions = clampNumber(progressInput.sessionsCount, 0, 100000);

  if (existingEntry) {
    try {
      await updateDoc(progressRef, {
        gameTitle: safeTitle,
        status: safeStatus,
        level: safeLevel,
        bestScore: safeScore,
        checkpointNote: safeNote,
        playMinutes: safeMinutes,
        sessionsCount: safeSessions,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, docPath);
    }
  } else {
    try {
      await setDoc(progressRef, {
        uid,
        gameId: game.id,
        gameTitle: safeTitle,
        status: safeStatus,
        level: safeLevel,
        bestScore: safeScore,
        checkpointNote: safeNote,
        playMinutes: safeMinutes,
        sessionsCount: safeSessions,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, docPath);
    }
  }
}

export async function deleteCloudGameProgress(uid, gameId) {
  if (!db || !uid || !gameId || !VALID_ID_RE.test(gameId)) return;
  const docPath = `users/${uid}/gameProgress/${gameId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'gameProgress', gameId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

// Social & Friends
export function subscribeFriends(uid, onData) {
  if (!db || !uid) return () => {};
  const path = `users/${uid}/friends`;
  const q = collection(db, 'users', uid, 'friends');
  return onSnapshot(
    q,
    (snapshot) => {
      const items = [];
      snapshot.forEach((d) => items.push(d.data()));
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function addFriend(uid, friendUid, friendName) {
  if (!db) throw new Error('Cloud database unavailable.');
  if (!uid || !friendUid || !VALID_ID_RE.test(friendUid) || uid === friendUid) {
    throw new Error('Invalid friend ID.');
  }
  const path = `users/${uid}/friends/${friendUid}`;
  const ref = doc(db, 'users', uid, 'friends', friendUid);
  try {
    await setDoc(ref, {
      friendUid,
      displayName: clampString(friendName, 48) || 'Friend',
      status: 'accepted',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeFriend(uid, friendUid) {
  if (!db || !uid || !friendUid) return;
  const path = `users/${uid}/friends/${friendUid}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'friends', friendUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchUserPublicProfile(friendUid) {
  if (!db || !friendUid || !VALID_ID_RE.test(friendUid)) return null;
  const path = `users/${friendUid}`;
  try {
    const snap = await getDoc(doc(db, 'users', friendUid));
    return snap.exists() ? snap.data() : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchFriendProgress(friendUid) {
  if (!db || !friendUid || !VALID_ID_RE.test(friendUid)) return [];
  const path = `users/${friendUid}/gameProgress`;
  try {
    const q = query(collection(db, 'users', friendUid, 'gameProgress'), where('uid', '==', friendUid));
    const snap = await getDocs(q);
    const items = [];
    snap.forEach((d) => items.push(d.data()));
    return items;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// Chat & Group Chats
export function subscribeChats(uid, onData) {
  if (!db || !uid) return () => {};
  const path = 'chats';
  const q = query(collection(db, 'chats'), where('members', 'array-contains', uid));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = [];
      snapshot.forEach((d) => items.push({ id: d.id, ...d.data() }));
      items.sort((a, b) => {
        const aMs = a.updatedAt?.toMillis ? a.updatedAt.toMillis() : 0;
        const bMs = b.updatedAt?.toMillis ? b.updatedAt.toMillis() : 0;
        return bMs - aMs;
      });
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function createChatRoom(members, isGroup, groupName) {
  if (!db) throw new Error('Cloud database unavailable.');
  const path = 'chats';
  try {
    const ref = await addDoc(collection(db, 'chats'), {
      members,
      isGroup: Boolean(isGroup),
      groupName: clampString(groupName, 64),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeMessages(chatId, onData) {
  if (!db || !chatId) return () => {};
  const path = `chats/${chatId}/messages`;
  const q = query(collection(db, 'chats', chatId, 'messages'));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = [];
      snapshot.forEach((d) => items.push({ id: d.id, ...d.data() }));
      items.sort((a, b) => {
        const aMs = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
        const bMs = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
        return aMs - bMs;
      });
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function sendMessage(chatId, senderUid, senderName, text) {
  if (!db || !chatId) return;
  const path = `chats/${chatId}/messages`;
  try {
    await addDoc(collection(db, 'chats', chatId, 'messages'), {
      senderUid,
      senderName: clampString(senderName, 48) || 'User',
      text: clampString(text, 1000),
      createdAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'chats', chatId), {
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
