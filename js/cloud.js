/**
 * Real-time Cloud Sync module for Kang using Firebase Firestore (Web v10 modular CDN).
 * Conflict-free schema (separate from YerPay's `trips` collection):
 *   kang/family_table                      -> roster, avatars, active session meta, endingChips, checkedTransfers
 *   kang/family_table/transactions/{txId}  -> individual chip transactions (concurrent-safe)
 *   kang/family_table/history/{histId}     -> saved completed sessions
 */

import { FIREBASE_CONFIG, isCloudConfigured } from "./firebase-config.js";

const FIREBASE_VERSION = "10.14.1";
const COLLECTION = "kang";
const TABLE_DOC_ID = "family_table";

let sdk = null;
let db = null;

export function isCloudEnabled() {
  return isCloudConfigured();
}

async function ensureDb() {
  if (!isCloudConfigured()) return null;
  if (db) return db;

  const [appMod, fsMod] = await Promise.all([
    import(`https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}/firebase-app.js`),
    import(`https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}/firebase-firestore.js`),
  ]);

  const app = appMod.getApps().length
    ? appMod.getApp()
    : appMod.initializeApp(FIREBASE_CONFIG);

  db = fsMod.getFirestore(app);
  sdk = fsMod;
  return db;
}

/**
 * Saves table metadata (roster, avatars, session meta, endingChips, checkedTransfers).
 */
export async function saveTableMeta(meta) {
  const firestore = await ensureDb();
  if (!firestore) return;

  const ref = sdk.doc(firestore, COLLECTION, TABLE_DOC_ID);
  await sdk.setDoc(
    ref,
    {
      roster: meta.roster,
      avatars: meta.avatars,
      sessionId: meta.sessionId,
      startedAt: meta.startedAt,
      activePlayers: meta.activePlayers,
      endingChips: meta.endingChips,
      checkedTransfers: meta.checkedTransfers,
      updatedAt: new Date().toISOString(),
    },
    { merge: true }
  );
}

/**
 * Adds a single transaction document (concurrent-safe across multiple phones).
 */
export async function saveCloudTransaction(tx) {
  const firestore = await ensureDb();
  if (!firestore) return;

  const ref = sdk.doc(firestore, COLLECTION, TABLE_DOC_ID, "transactions", tx.id);
  await sdk.setDoc(ref, tx);
}

/**
 * Deletes a single transaction document.
 */
export async function deleteCloudTransaction(txId) {
  const firestore = await ensureDb();
  if (!firestore) return;

  const ref = sdk.doc(firestore, COLLECTION, TABLE_DOC_ID, "transactions", txId);
  await sdk.deleteDoc(ref);
}

/**
 * Deletes multiple transaction documents (e.g., when resetting or finishing a session).
 */
export async function clearCloudTransactions(txIds) {
  const firestore = await ensureDb();
  if (!firestore || !txIds || txIds.length === 0) return;

  await Promise.all(
    txIds.map((id) => sdk.deleteDoc(sdk.doc(firestore, COLLECTION, TABLE_DOC_ID, "transactions", id)))
  );
}

/**
 * Saves a finished game session into history subcollection.
 */
export async function saveCloudHistory(record) {
  const firestore = await ensureDb();
  if (!firestore) return;

  const ref = sdk.doc(firestore, COLLECTION, TABLE_DOC_ID, "history", record.id);
  await sdk.setDoc(ref, record);
}

/**
 * Deletes a saved game session from history subcollection.
 */
export async function deleteCloudHistory(histId) {
  const firestore = await ensureDb();
  if (!firestore) return;

  const ref = sdk.doc(firestore, COLLECTION, TABLE_DOC_ID, "history", histId);
  await sdk.deleteDoc(ref);
}

/**
 * Subscribes to real-time updates for the shared family table, its transactions, and its history.
 */
export async function subscribeToFamilyTable({ onMeta, onTransactions, onHistory, onError }) {
  const firestore = await ensureDb();
  if (!firestore) return () => {};

  const tableRef = sdk.doc(firestore, COLLECTION, TABLE_DOC_ID);
  const txCol = sdk.collection(firestore, COLLECTION, TABLE_DOC_ID, "transactions");
  const histCol = sdk.collection(firestore, COLLECTION, TABLE_DOC_ID, "history");

  const unsubMeta = sdk.onSnapshot(
    tableRef,
    (snap) => {
      onMeta?.(snap.exists() ? snap.data() : null);
    },
    (err) => onError?.(err)
  );

  const unsubTx = sdk.onSnapshot(
    txCol,
    (snap) => {
      const list = snap.docs
        .map((d) => d.data())
        .sort((a, b) => (a.time || "").localeCompare(b.time || ""));
      onTransactions?.(list);
    },
    (err) => onError?.(err)
  );

  const unsubHist = sdk.onSnapshot(
    histCol,
    (snap) => {
      const list = snap.docs
        .map((d) => d.data())
        .sort((a, b) => (b.finishedAt || "").localeCompare(a.finishedAt || ""));
      onHistory?.(list);
    },
    (err) => onError?.(err)
  );

  return () => {
    unsubMeta();
    unsubTx();
    unsubHist();
  };
}
