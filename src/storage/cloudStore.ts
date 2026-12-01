import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type Unsubscribe,
  type UpdateData,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../services/firebaseClient';
import type {
  BusinessProfile,
  CategoryItem,
  MenuItem,
  StaffAccount,
  ThemeConfig,
  TransactionRecord,
} from '../types/pos';

export interface CloudShopBundle {
  profile: BusinessProfile;
  categories: CategoryItem[];
  menus: MenuItem[];
  transactions: TransactionRecord[];
  staff: StaffAccount[];
  theme: ThemeConfig;
}

function isCloudReady(ownerId: string): boolean {
  const user = auth.currentUser;
  return Boolean(user && user.uid === ownerId && user.emailVerified);
}

function cleanThemeForFirestore(theme: ThemeConfig): ThemeConfig {
  const cleaned: ThemeConfig = {};
  const entries = Object.entries(theme || {}).slice(0, 30);
  for (const [key, val] of entries) {
    if (!val || typeof val !== 'object') continue;
    const item: ThemeConfig[string] = {
      type: val.type,
      colorHex: String(val.colorHex || '#111827').slice(0, 32),
    };
    if (typeof val.text === 'string' && val.text.length > 0) {
      item.text = val.text.slice(0, 60);
    }
    if (typeof val.icon === 'string' && val.icon.length > 0) {
      item.icon = val.icon.slice(0, 60);
    }
    if (typeof val.bgImage === 'string' && val.bgImage.length > 0 && val.bgImage.length <= 250000) {
      item.bgImage = val.bgImage;
    }
    cleaned[key] = item;
  }
  return cleaned;
}

function serializeMenu(ownerId: string, item: MenuItem, isCreate: boolean) {
  const base: Record<string, unknown> = {
    id: item.id,
    name: (item.name || 'Menu').trim().slice(0, 120),
    price: Number.isFinite(item.price) ? Math.max(0, Number(item.price)) : 0,
    category: (item.category || 'makanan').trim().slice(0, 80),
    icon: (item.icon || 'utensils').trim().slice(0, 64),
    color: (item.color || '#FFFFFF').trim().slice(0, 32),
    stock: Number.isFinite(item.stock) ? Math.round(item.stock) : 0,
    favorite: Boolean(item.favorite),
    ownerId,
    updatedAt: serverTimestamp(),
  };
  if (typeof item.image === 'string' && item.image.length > 0 && item.image.length <= 300000) {
    base.image = item.image;
  }
  if (isCreate) {
    base.createdAt = serverTimestamp();
  }
  return base;
}

function serializeTransaction(ownerId: string, trx: TransactionRecord, isCreate: boolean) {
  const safeItems = (trx.items || []).slice(0, 100).map((i) => ({
    id: String(i.id || 'item'),
    name: String(i.name || 'Item').slice(0, 120),
    price: Number.isFinite(i.price) ? Number(i.price) : 0,
    qty: Number.isFinite(i.qty) ? Math.max(1, Math.round(i.qty)) : 1,
    isManual: Boolean(i.isManual),
  }));

  const base: Record<string, unknown> = {
    id: trx.id,
    buyer: (trx.buyer || 'Pelanggan').trim().slice(0, 120),
    items: safeItems,
    total: Number.isFinite(trx.total) ? Math.max(0, Number(trx.total)) : 0,
    method: trx.method,
    paid: Number.isFinite(trx.paid) ? Math.max(0, Number(trx.paid)) : 0,
    change: Number.isFinite(trx.change) ? Math.max(0, Number(trx.change)) : 0,
    remaining: Number.isFinite(trx.remaining) ? Math.max(0, Number(trx.remaining)) : 0,
    timestamp: Math.round(trx.timestamp || Date.now()),
    date: (trx.date || '').slice(0, 40) || 'Hari ini',
    operatorName: (trx.operatorName || 'Admin').slice(0, 120),
    operatorUid: (trx.operatorUid || ownerId).slice(0, 128),
    operatorRole: trx.operatorRole === 'kasir' ? 'kasir' : 'admin',
    ownerId,
    updatedAt: serverTimestamp(),
  };
  if (isCreate) {
    base.createdAt = serverTimestamp();
  }
  return base;
}

export async function ensureCloudShopExists(
  ownerId: string,
  profile: BusinessProfile,
  theme: ThemeConfig
): Promise<boolean> {
  if (!isCloudReady(ownerId)) return false;
  const shopPath = `shops/${ownerId}`;
  const shopRef = doc(db, 'shops', ownerId);
  try {
    const snap = await getDoc(shopRef);
    if (snap.exists()) {
      return false; // Already existed in cloud
    }
    const payload: Record<string, unknown> = {
      ownerId,
      name: (profile.name || 'ISZI').trim().slice(0, 120),
      address: (profile.address || 'Indonesia').trim().slice(0, 240),
      email: (profile.email || auth.currentUser?.email || 'user@gmail.com').trim().slice(0, 160),
      joinedAt: Math.round(profile.joinedAt || Date.now()),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (profile.googleEmail) {
      payload.googleEmail = profile.googleEmail.slice(0, 160);
    }
    if (profile.photoUrl && profile.photoUrl.length <= 500) {
      payload.photoUrl = profile.photoUrl;
    }
    const cleanedTheme = cleanThemeForFirestore(theme);
    if (Object.keys(cleanedTheme).length > 0) {
      payload.theme = cleanedTheme;
    }
    await setDoc(shopRef, payload);
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, shopPath);
  }
}

export async function fetchCloudShopBundle(ownerId: string): Promise<CloudShopBundle | null> {
  if (!isCloudReady(ownerId)) return null;
  const shopRef = doc(db, 'shops', ownerId);
  let shopSnap;
  try {
    shopSnap = await getDoc(shopRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `shops/${ownerId}`);
  }

  if (!shopSnap.exists()) {
    return null;
  }

  const shopData = shopSnap.data();
  const profile: BusinessProfile = {
    ownerId,
    name: String(shopData.name || 'ISZI'),
    address: String(shopData.address || 'Indonesia'),
    email: String(shopData.email || ''),
    googleEmail: shopData.googleEmail ? String(shopData.googleEmail) : undefined,
    photoUrl: shopData.photoUrl ? String(shopData.photoUrl) : undefined,
    joinedAt: typeof shopData.joinedAt === 'number' ? shopData.joinedAt : Date.now(),
  };
  const theme: ThemeConfig =
    shopData.theme && typeof shopData.theme === 'object' ? (shopData.theme as ThemeConfig) : {};

  const readSub = async <T,>(subName: string): Promise<T[]> => {
    const colPath = `shops/${ownerId}/${subName}`;
    try {
      const q = query(collection(db, 'shops', ownerId, subName), where('ownerId', '==', ownerId));
      const snap = await getDocs(q);
      return snap.docs.map((d) => d.data() as T);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, colPath);
    }
  };

  const [categories, menus, transactions, staff] = await Promise.all([
    readSub<CategoryItem>('categories'),
    readSub<MenuItem>('menus'),
    readSub<TransactionRecord>('transactions'),
    readSub<StaffAccount>('staff'),
  ]);

  transactions.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));

  return { profile, categories, menus, transactions, staff, theme };
}

export async function pushLocalBundleToCloud(
  ownerId: string,
  bundle: CloudShopBundle
): Promise<void> {
  if (!isCloudReady(ownerId)) return;
  await ensureCloudShopExists(ownerId, bundle.profile, bundle.theme);

  const ops: Array<{ path: string; ref: ReturnType<typeof doc>; data: Record<string, unknown> }> = [];
  for (const cat of bundle.categories) {
    const p = `shops/${ownerId}/categories/${cat.uid}`;
    ops.push({
      path: p,
      ref: doc(db, 'shops', ownerId, 'categories', cat.uid),
      data: {
        uid: cat.uid,
        id: cat.id.slice(0, 80),
        name: cat.name.slice(0, 80),
        ownerId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
    });
  }
  for (const m of bundle.menus) {
    const p = `shops/${ownerId}/menus/${m.id}`;
    ops.push({
      path: p,
      ref: doc(db, 'shops', ownerId, 'menus', m.id),
      data: serializeMenu(ownerId, m, true),
    });
  }
  for (const t of bundle.transactions) {
    if (!t.items || t.items.length === 0) continue;
    const p = `shops/${ownerId}/transactions/${t.id}`;
    ops.push({
      path: p,
      ref: doc(db, 'shops', ownerId, 'transactions', t.id),
      data: serializeTransaction(ownerId, t, true),
    });
  }
  for (const s of bundle.staff) {
    const p = `shops/${ownerId}/staff/${s.uid}`;
    ops.push({
      path: p,
      ref: doc(db, 'shops', ownerId, 'staff', s.uid),
      data: {
        uid: s.uid,
        name: s.name.slice(0, 120),
        username: s.username.slice(0, 80),
        email: s.email.slice(0, 160),
        role: s.role === 'admin' ? 'admin' : 'kasir',
        joinedAt: Math.round(s.joinedAt || Date.now()),
        ownerId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
    });
  }

  for (let i = 0; i < ops.length; i += 400) {
    const chunk = ops.slice(i, i + 400);
    const batch = writeBatch(db);
    for (const op of chunk) {
      batch.set(op.ref, op.data);
    }
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, chunk[0]?.path || `shops/${ownerId}`);
    }
  }
}

export function subscribeShopCloud(
  ownerId: string,
  callbacks: {
    onProfile?: (profile: BusinessProfile, theme: ThemeConfig) => void;
    onCategories?: (cats: CategoryItem[]) => void;
    onMenus?: (menus: MenuItem[]) => void;
    onTransactions?: (trxs: TransactionRecord[]) => void;
    onStaff?: (staff: StaffAccount[]) => void;
    onError?: (err: unknown) => void;
  }
): () => void {
  if (!isCloudReady(ownerId)) {
    return () => {};
  }

  const unsubs: Unsubscribe[] = [];

  unsubs.push(
    onSnapshot(
      doc(db, 'shops', ownerId),
      (snap) => {
        if (!snap.exists()) return;
        const d = snap.data();
        callbacks.onProfile?.(
          {
            ownerId,
            name: String(d.name || 'ISZI'),
            address: String(d.address || 'Indonesia'),
            email: String(d.email || ''),
            googleEmail: d.googleEmail ? String(d.googleEmail) : undefined,
            photoUrl: d.photoUrl ? String(d.photoUrl) : undefined,
            joinedAt: typeof d.joinedAt === 'number' ? d.joinedAt : Date.now(),
          },
          d.theme && typeof d.theme === 'object' ? (d.theme as ThemeConfig) : {}
        );
      },
      (error) => {
        callbacks.onError?.(error);
        handleFirestoreError(error, OperationType.GET, `shops/${ownerId}`);
      }
    )
  );

  const subCol = <T,>(
    name: string,
    handler?: (rows: T[]) => void,
    transform?: (rows: T[]) => T[]
  ) => {
    const q = query(collection(db, 'shops', ownerId, name), where('ownerId', '==', ownerId));
    unsubs.push(
      onSnapshot(
        q,
        (snap) => {
          const rows = snap.docs.map((d) => d.data() as T);
          handler?.(transform ? transform(rows) : rows);
        },
        (error) => {
          callbacks.onError?.(error);
          handleFirestoreError(error, OperationType.LIST, `shops/${ownerId}/${name}`);
        }
      )
    );
  };

  subCol<CategoryItem>('categories', callbacks.onCategories);
  subCol<MenuItem>('menus', callbacks.onMenus);
  subCol<TransactionRecord>('transactions', callbacks.onTransactions, (rows) =>
    [...rows].sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0))
  );
  subCol<StaffAccount>('staff', callbacks.onStaff);

  return () => {
    unsubs.forEach((u) => u());
  };
}

export async function cloudUpdateProfile(
  ownerId: string,
  profile: BusinessProfile
): Promise<void> {
  if (!isCloudReady(ownerId)) return;
  const path = `shops/${ownerId}`;
  try {
    const payload: UpdateData<DocumentData> = {
      name: profile.name.trim().slice(0, 120),
      address: (profile.address || 'Indonesia').trim().slice(0, 240),
      updatedAt: serverTimestamp(),
    };
    if (profile.googleEmail) payload.googleEmail = profile.googleEmail.slice(0, 160);
    if (profile.photoUrl && profile.photoUrl.length <= 500) payload.photoUrl = profile.photoUrl;
    await updateDoc(doc(db, 'shops', ownerId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cloudUpdateTheme(ownerId: string, theme: ThemeConfig): Promise<void> {
  if (!isCloudReady(ownerId)) return;
  const path = `shops/${ownerId}`;
  try {
    await updateDoc(doc(db, 'shops', ownerId), {
      theme: cleanThemeForFirestore(theme),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cloudAddCategory(ownerId: string, cat: CategoryItem): Promise<void> {
  if (!isCloudReady(ownerId)) return;
  const path = `shops/${ownerId}/categories/${cat.uid}`;
  try {
    await setDoc(doc(db, 'shops', ownerId, 'categories', cat.uid), {
      uid: cat.uid,
      id: cat.id.slice(0, 80),
      name: cat.name.slice(0, 80),
      ownerId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function cloudDeleteCategory(ownerId: string, uid: string): Promise<void> {
  if (!isCloudReady(ownerId)) return;
  const path = `shops/${ownerId}/categories/${uid}`;
  try {
    await deleteDoc(doc(db, 'shops', ownerId, 'categories', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function cloudCreateMenu(ownerId: string, item: MenuItem): Promise<void> {
  if (!isCloudReady(ownerId)) return;
  const path = `shops/${ownerId}/menus/${item.id}`;
  try {
    await setDoc(doc(db, 'shops', ownerId, 'menus', item.id), serializeMenu(ownerId, item, true));
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function cloudUpdateMenu(
  ownerId: string,
  id: string,
  patch: Partial<MenuItem>
): Promise<void> {
  if (!isCloudReady(ownerId)) return;
  const path = `shops/${ownerId}/menus/${id}`;
  try {
    const payload: UpdateData<DocumentData> = { updatedAt: serverTimestamp() };
    if (patch.name !== undefined) payload.name = patch.name.trim().slice(0, 120);
    if (patch.price !== undefined) payload.price = Math.max(0, Number(patch.price));
    if (patch.category !== undefined) payload.category = patch.category.trim().slice(0, 80);
    if (patch.icon !== undefined) payload.icon = patch.icon.trim().slice(0, 64);
    if (patch.color !== undefined) payload.color = patch.color.trim().slice(0, 32);
    if (patch.stock !== undefined) payload.stock = Math.round(patch.stock);
    if (patch.favorite !== undefined) payload.favorite = Boolean(patch.favorite);
    if (typeof patch.image === 'string' && patch.image.length > 0 && patch.image.length <= 300000) {
      payload.image = patch.image;
    }
    await updateDoc(doc(db, 'shops', ownerId, 'menus', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cloudDeleteMenu(ownerId: string, id: string): Promise<void> {
  if (!isCloudReady(ownerId)) return;
  const path = `shops/${ownerId}/menus/${id}`;
  try {
    await deleteDoc(doc(db, 'shops', ownerId, 'menus', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function cloudCreateTransaction(
  ownerId: string,
  trx: TransactionRecord
): Promise<void> {
  if (!isCloudReady(ownerId)) return;
  const path = `shops/${ownerId}/transactions/${trx.id}`;
  try {
    await setDoc(
      doc(db, 'shops', ownerId, 'transactions', trx.id),
      serializeTransaction(ownerId, trx, true)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function cloudUpdateTransaction(
  ownerId: string,
  trx: TransactionRecord
): Promise<void> {
  if (!isCloudReady(ownerId)) return;
  const path = `shops/${ownerId}/transactions/${trx.id}`;
  try {
    const safeItems = (trx.items || []).slice(0, 100).map((i) => ({
      id: String(i.id || 'item'),
      name: String(i.name || 'Item').slice(0, 120),
      price: Number.isFinite(i.price) ? Number(i.price) : 0,
      qty: Number.isFinite(i.qty) ? Math.max(1, Math.round(i.qty)) : 1,
      isManual: Boolean(i.isManual),
    }));
    await updateDoc(doc(db, 'shops', ownerId, 'transactions', trx.id), {
      buyer: (trx.buyer || 'Pelanggan').trim().slice(0, 120),
      items: safeItems,
      total: Number.isFinite(trx.total) ? Math.max(0, Number(trx.total)) : 0,
      method: trx.method,
      paid: Number.isFinite(trx.paid) ? Math.max(0, Number(trx.paid)) : 0,
      change: Number.isFinite(trx.change) ? Math.max(0, Number(trx.change)) : 0,
      remaining: Number.isFinite(trx.remaining) ? Math.max(0, Number(trx.remaining)) : 0,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cloudDeleteTransaction(ownerId: string, trxId: string): Promise<void> {
  if (!isCloudReady(ownerId)) return;
  const path = `shops/${ownerId}/transactions/${trxId}`;
  try {
    await deleteDoc(doc(db, 'shops', ownerId, 'transactions', trxId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function cloudAddStaff(ownerId: string, staff: StaffAccount): Promise<void> {
  if (!isCloudReady(ownerId)) return;
  const path = `shops/${ownerId}/staff/${staff.uid}`;
  try {
    await setDoc(doc(db, 'shops', ownerId, 'staff', staff.uid), {
      uid: staff.uid,
      name: staff.name.slice(0, 120),
      username: staff.username.slice(0, 80),
      email: staff.email.slice(0, 160),
      role: staff.role === 'admin' ? 'admin' : 'kasir',
      joinedAt: Math.round(staff.joinedAt || Date.now()),
      ownerId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
