import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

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
      userId: auth.currentUser?.uid || null,
      email: auth.currentUser?.email || null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId || null,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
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
  return onAuthStateChanged(auth, callback);
}

export async function signInWithGoogle() {
  return signInWithPopup(auth, googleProvider);
}

export async function signOutAccount() {
  return signOut(auth);
}

export async function ensureUserProfile(user, localFavorites = [], localRecent = []) {
  if (!user?.uid) return null;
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
  if (!uid || !gameId || !VALID_ID_RE.test(gameId)) return;
  const docPath = `users/${uid}/gameProgress/${gameId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'gameProgress', gameId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}
