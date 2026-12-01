import AsyncStorage from '@react-native-async-storage/async-storage';
import type {
  AuthSession,
  BusinessProfile,
  CategoryItem,
  MenuItem,
  StaffAccount,
  ThemeConfig,
  TransactionRecord,
  UserRole,
} from '../types/pos';

const KEYS = {
  CURRENT_SESSION: '@iszi:current_session',
  AUTH_ACCOUNTS: '@iszi:auth_accounts',
  DARK_MODE: '@iszi:dark_mode',
  profile: (ownerId: string) => `@iszi:profile:${ownerId}`,
  categories: (ownerId: string) => `@iszi:categories:${ownerId}`,
  menus: (ownerId: string) => `@iszi:menus:${ownerId}`,
  transactions: (ownerId: string) => `@iszi:transactions:${ownerId}`,
  staff: (ownerId: string) => `@iszi:staff:${ownerId}`,
  theme: (ownerId: string) => `@iszi:theme:${ownerId}`,
};

interface StoredAccount {
  uid: string;
  email: string;
  password?: string;
  displayName: string;
  role: UserRole;
  ownerId: string;
  provider: 'password' | 'google';
  photoUrl?: string;
}

async function readJson<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

async function writeJson<T>(key: string, value: T): Promise<void> {
  await AsyncStorage.setItem(key, JSON.stringify(value));
}

export async function getCurrentSession(): Promise<AuthSession | null> {
  return readJson<AuthSession | null>(KEYS.CURRENT_SESSION, null);
}

export async function clearSession(): Promise<void> {
  await AsyncStorage.removeItem(KEYS.CURRENT_SESSION);
}

export async function registerBusinessAccount(params: {
  businessName: string;
  address: string;
  email: string;
  password: string;
}): Promise<AuthSession> {
  const email = params.email.trim().toLowerCase();
  if (!email.includes('@')) {
    throw new Error('Format email tidak valid.');
  }
  if (params.password.length < 6) {
    throw new Error('Password minimal 6 karakter.');
  }
  if (!params.businessName.trim()) {
    throw new Error('Nama usaha wajib diisi.');
  }

  const accounts = await readJson<Record<string, StoredAccount>>(KEYS.AUTH_ACCOUNTS, {});
  if (accounts[email]) {
    throw new Error('Email sudah terdaftar.');
  }

  const uid = `owner_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const account: StoredAccount = {
    uid,
    email,
    password: params.password,
    displayName: params.businessName.trim(),
    role: 'admin',
    ownerId: uid,
    provider: 'password',
  };

  accounts[email] = account;
  await writeJson(KEYS.AUTH_ACCOUNTS, accounts);

  const profile: BusinessProfile = {
    ownerId: uid,
    name: params.businessName.trim(),
    address: params.address.trim() || 'Indonesia',
    email,
    joinedAt: Date.now(),
  };
  await writeJson(KEYS.profile(uid), profile);

  const session: AuthSession = {
    uid,
    email,
    displayName: profile.name,
    role: 'admin',
    ownerId: uid,
    provider: 'password',
  };
  await writeJson(KEYS.CURRENT_SESSION, session);
  return session;
}

export async function loginWithCredentials(inputId: string, password: string): Promise<AuthSession> {
  const cleanId = inputId.trim().toLowerCase();
  if (!cleanId || !password) {
    throw new Error('Email/ID dan password wajib diisi.');
  }
  const email = cleanId.includes('@') ? cleanId : `${cleanId}@sahabatusahamu.com`;
  const accounts = await readJson<Record<string, StoredAccount>>(KEYS.AUTH_ACCOUNTS, {});
  const account = accounts[email];

  if (!account) {
    throw new Error('Akun tidak ditemukan. Silakan daftar atau masuk dengan Google.');
  }
  if (account.provider === 'google' && !account.password) {
    throw new Error('Akun ini terdaftar via Google. Silakan gunakan tombol Masuk dengan Google.');
  }
  if (account.password !== password) {
    throw new Error('Password salah.');
  }

  const session: AuthSession = {
    uid: account.uid,
    email: account.email,
    displayName: account.displayName,
    role: account.role,
    ownerId: account.ownerId,
    provider: account.provider,
    photoUrl: account.photoUrl,
  };
  await writeJson(KEYS.CURRENT_SESSION, session);
  return session;
}

export async function loginWithGoogleProfile(googleUser: {
  email: string;
  name?: string;
  picture?: string;
  businessName?: string;
  address?: string;
}): Promise<AuthSession> {
  const email = googleUser.email.trim().toLowerCase();
  if (!email || !email.includes('@')) {
    throw new Error('Email Google/Gmail tidak valid.');
  }

  const accounts = await readJson<Record<string, StoredAccount>>(KEYS.AUTH_ACCOUNTS, {});
  let account = accounts[email];

  if (!account) {
    const uid = `google_${email.replace(/[^a-z0-9]/g, '_')}`;
    const displayName = googleUser.businessName?.trim() || googleUser.name?.trim() || email.split('@')[0];
    account = {
      uid,
      email,
      displayName,
      role: 'admin',
      ownerId: uid,
      provider: 'google',
      photoUrl: googleUser.picture,
    };
    accounts[email] = account;
    await writeJson(KEYS.AUTH_ACCOUNTS, accounts);

    const profile: BusinessProfile = {
      ownerId: uid,
      name: displayName,
      address: googleUser.address?.trim() || 'Indonesia',
      email,
      googleEmail: email,
      photoUrl: googleUser.picture,
      joinedAt: Date.now(),
    };
    await writeJson(KEYS.profile(uid), profile);
  } else {
    account.photoUrl = googleUser.picture || account.photoUrl;
    accounts[email] = account;
    await writeJson(KEYS.AUTH_ACCOUNTS, accounts);
  }

  const session: AuthSession = {
    uid: account.uid,
    email: account.email,
    displayName: account.displayName,
    role: account.role,
    ownerId: account.ownerId,
    provider: 'google',
    photoUrl: account.photoUrl,
  };
  await writeJson(KEYS.CURRENT_SESSION, session);
  return session;
}

export async function loginWithFirebaseUser(firebaseUser: {
  uid: string;
  email: string;
  displayName?: string | null;
  photoURL?: string | null;
}): Promise<AuthSession> {
  const email = firebaseUser.email.trim().toLowerCase();
  const uid = firebaseUser.uid;
  const legacyUid = `google_${email.replace(/[^a-z0-9]/g, '_')}`;

  // Migrate legacy local-only Google bundle to Firebase UID if new UID is empty locally
  if (legacyUid !== uid) {
    const existingNew = await readJson<BusinessProfile | null>(KEYS.profile(uid), null);
    const existingOld = await readJson<BusinessProfile | null>(KEYS.profile(legacyUid), null);
    if (!existingNew && existingOld) {
      const oldBundle = await loadShopBundle(legacyUid);
      await Promise.all([
        saveProfile(uid, { ...oldBundle.profile, ownerId: uid, email, googleEmail: email }),
        saveCategories(uid, oldBundle.categories),
        saveMenus(uid, oldBundle.menus),
        saveTransactions(uid, oldBundle.transactions),
        saveTheme(uid, oldBundle.theme),
      ]);
    }
  }

  const currentProfile = await readJson<BusinessProfile | null>(KEYS.profile(uid), null);
  if (!currentProfile) {
    const displayName = firebaseUser.displayName?.trim() || email.split('@')[0] || 'ISZI';
    await saveProfile(uid, {
      ownerId: uid,
      name: displayName,
      address: 'Indonesia',
      email,
      googleEmail: email,
      photoUrl: firebaseUser.photoURL || undefined,
      joinedAt: Date.now(),
    });
  }

  const session: AuthSession = {
    uid,
    email,
    displayName: firebaseUser.displayName?.trim() || currentProfile?.name || email.split('@')[0],
    role: 'admin',
    ownerId: uid,
    provider: 'google',
    photoUrl: firebaseUser.photoURL || currentProfile?.photoUrl,
    cloudSynced: true,
  };
  await writeJson(KEYS.CURRENT_SESSION, session);
  return session;
}

export async function addStaffAccount(params: {
  ownerId: string;
  name: string;
  username: string;
  password: string;
  role: UserRole;
}): Promise<StaffAccount> {
  const username = params.username.trim().toLowerCase().replace(/\s+/g, '');
  if (!params.name.trim() || !username || params.password.length < 6) {
    throw new Error('Nama, ID karyawan, dan password (min 6 karakter) wajib diisi.');
  }
  const virtualEmail = username.includes('@') ? username : `${username}@sahabatusahamu.com`;
  const accounts = await readJson<Record<string, StoredAccount>>(KEYS.AUTH_ACCOUNTS, {});
  if (accounts[virtualEmail]) {
    throw new Error('ID karyawan sudah digunakan.');
  }

  const uid = `staff_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  accounts[virtualEmail] = {
    uid,
    email: virtualEmail,
    password: params.password,
    displayName: params.name.trim(),
    role: params.role,
    ownerId: params.ownerId,
    provider: 'password',
  };
  await writeJson(KEYS.AUTH_ACCOUNTS, accounts);

  const staffEntry: StaffAccount = {
    uid,
    name: params.name.trim(),
    username,
    email: virtualEmail,
    role: params.role,
    ownerId: params.ownerId,
    joinedAt: Date.now(),
  };
  const list = await readJson<StaffAccount[]>(KEYS.staff(params.ownerId), []);
  const updated = [staffEntry, ...list];
  await writeJson(KEYS.staff(params.ownerId), updated);
  return staffEntry;
}

export async function loadShopBundle(ownerId: string): Promise<{
  profile: BusinessProfile;
  categories: CategoryItem[];
  menus: MenuItem[];
  transactions: TransactionRecord[];
  staff: StaffAccount[];
  theme: ThemeConfig;
}> {
  const [profile, categories, menus, transactions, staff, theme] = await Promise.all([
    readJson<BusinessProfile>(KEYS.profile(ownerId), {
      ownerId,
      name: 'ISZI',
      address: 'Nusadua Bali',
      email: '',
      joinedAt: Date.now(),
    }),
    readJson<CategoryItem[]>(KEYS.categories(ownerId), []),
    readJson<MenuItem[]>(KEYS.menus(ownerId), []),
    readJson<TransactionRecord[]>(KEYS.transactions(ownerId), []),
    readJson<StaffAccount[]>(KEYS.staff(ownerId), []),
    readJson<ThemeConfig>(KEYS.theme(ownerId), {}),
  ]);
  return { profile, categories, menus, transactions, staff, theme };
}

export async function saveProfile(ownerId: string, profile: BusinessProfile): Promise<void> {
  await writeJson(KEYS.profile(ownerId), profile);
}

export async function saveCategories(ownerId: string, categories: CategoryItem[]): Promise<void> {
  await writeJson(KEYS.categories(ownerId), categories);
}

export async function saveMenus(ownerId: string, menus: MenuItem[]): Promise<void> {
  await writeJson(KEYS.menus(ownerId), menus);
}

export async function saveTransactions(ownerId: string, transactions: TransactionRecord[]): Promise<void> {
  await writeJson(KEYS.transactions(ownerId), transactions);
}

export async function saveTheme(ownerId: string, theme: ThemeConfig): Promise<void> {
  await writeJson(KEYS.theme(ownerId), theme);
}

export async function getDarkMode(): Promise<boolean> {
  return readJson<boolean>(KEYS.DARK_MODE, false);
}

export async function saveDarkMode(enabled: boolean): Promise<void> {
  await writeJson(KEYS.DARK_MODE, enabled);
}

export async function exportMobileDatabaseJson(ownerId: string): Promise<string> {
  const bundle = await loadShopBundle(ownerId);
  return JSON.stringify({ exportedAt: new Date().toISOString(), ...bundle }, null, 2);
}

export async function importMobileDatabaseJson(ownerId: string, rawJson: string): Promise<void> {
  const parsed = JSON.parse(rawJson);
  if (Array.isArray(parsed.categories)) await saveCategories(ownerId, parsed.categories);
  if (Array.isArray(parsed.menus)) await saveMenus(ownerId, parsed.menus);
  if (Array.isArray(parsed.transactions)) await saveTransactions(ownerId, parsed.transactions);
  if (parsed.theme && typeof parsed.theme === 'object') await saveTheme(ownerId, parsed.theme);
  if (parsed.profile && typeof parsed.profile === 'object') {
    await saveProfile(ownerId, { ...parsed.profile, ownerId });
  }
}
