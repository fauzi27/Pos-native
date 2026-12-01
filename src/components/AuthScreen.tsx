import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import * as Google from 'expo-auth-session/providers/google';
import { GoogleAuthProvider, signInWithCredential, signInWithPopup } from 'firebase/auth';
import {
  auth,
  GOOGLE_ANDROID_CLIENT_ID,
  GOOGLE_IOS_CLIENT_ID,
  GOOGLE_WEB_CLIENT_ID,
} from '../services/firebaseClient';
import type { AuthSession } from '../types/pos';
import {
  loginWithCredentials,
  loginWithFirebaseUser,
  loginWithGoogleProfile,
  registerBusinessAccount,
} from '../storage/mobileStore';

WebBrowser.maybeCompleteAuthSession();

interface AuthScreenProps {
  onAuthenticated: (session: AuthSession) => void;
}

function NativeGoogleOAuthButton({
  disabled,
  onSuccess,
  onError,
  onFallbackLocal,
}: {
  disabled: boolean;
  onSuccess: (cred: { idToken?: string; accessToken?: string }) => void;
  onError: (msg: string) => void;
  onFallbackLocal: () => void;
}) {
  const [request, response, promptAsync] = Google.useAuthRequest({
    webClientId: GOOGLE_WEB_CLIENT_ID || undefined,
    androidClientId: GOOGLE_ANDROID_CLIENT_ID || undefined,
    iosClientId: GOOGLE_IOS_CLIENT_ID || undefined,
  });

  useEffect(() => {
    if (response?.type === 'success') {
      const idToken = response.authentication?.idToken || response.params?.id_token;
      const accessToken = response.authentication?.accessToken;
      if (idToken || accessToken) {
        onSuccess({ idToken, accessToken });
      } else {
        onError('Token Google tidak ditemukan.');
      }
    } else if (response?.type === 'error') {
      onError('Login Google dibatalkan atau gagal.');
    }
  }, [response, onSuccess, onError]);

  return (
    <View>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel="Masuk dengan Google atau Gmail"
        disabled={disabled || !request}
        onPress={() => promptAsync()}
        style={styles.googleBtn}
      >
        <FontAwesome5 name="google" size={16} color="#DC2626" />
        <Text style={styles.googleBtnText}>Masuk dengan Google (Cloud Sync)</Text>
      </TouchableOpacity>
      <TouchableOpacity accessibilityRole="button" onPress={onFallbackLocal}>
        <Text style={styles.offlineLink}>Atau masuk Gmail mode offline</Text>
      </TouchableOpacity>
    </View>
  );
}

export default function AuthScreen({ onAuthenticated }: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [loginId, setLoginId] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [showLoginPass, setShowLoginPass] = useState(false);

  const [bizName, setBizName] = useState('');
  const [bizAddress, setBizAddress] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPass, setRegPass] = useState('');
  const [showRegPass, setShowRegPass] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [gmailModalOpen, setGmailModalOpen] = useState(false);
  const [gmailInput, setGmailInput] = useState('');
  const [gmailBizName, setGmailBizName] = useState('');

  const hasNativeGoogleClient = Boolean(GOOGLE_ANDROID_CLIENT_ID || GOOGLE_WEB_CLIENT_ID);

  const handleLogin = async () => {
    setErrorMsg(null);
    setLoading(true);
    try {
      const session = await loginWithCredentials(loginId, loginPass);
      onAuthenticated(session);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal masuk.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    setErrorMsg(null);
    setLoading(true);
    try {
      const session = await registerBusinessAccount({
        businessName: bizName,
        address: bizAddress,
        email: regEmail,
        password: regPass,
      });
      onAuthenticated(session);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal mendaftar.');
    } finally {
      setLoading(false);
    }
  };

  const handleWebGoogleSignIn = async () => {
    setErrorMsg(null);
    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const result = await signInWithPopup(auth, provider);
      if (!result.user?.email) {
        throw new Error('Email akun Google tidak terbaca.');
      }
      const session = await loginWithFirebaseUser({
        uid: result.user.uid,
        email: result.user.email,
        displayName: result.user.displayName,
        photoURL: result.user.photoURL,
      });
      onAuthenticated(session);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Gagal login Google.';
      if (message.includes('popup-closed-by-user')) {
        setErrorMsg('Login Google dibatalkan.');
      } else if (message.includes('popup-blocked')) {
        setErrorMsg('Popup diblokir browser. Izinkan popup atau pakai mode Gmail lokal di bawah.');
      } else {
        setErrorMsg(message);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleNativeGoogleCred = async (cred: { idToken?: string; accessToken?: string }) => {
    setErrorMsg(null);
    setLoading(true);
    try {
      const credential = GoogleAuthProvider.credential(
        cred.idToken || null,
        cred.accessToken || null
      );
      const result = await signInWithCredential(auth, credential);
      if (!result.user?.email) {
        throw new Error('Email akun Google tidak terbaca.');
      }
      const session = await loginWithFirebaseUser({
        uid: result.user.uid,
        email: result.user.email,
        displayName: result.user.displayName,
        photoURL: result.user.photoURL,
      });
      onAuthenticated(session);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal autentikasi Firebase Google.');
    } finally {
      setLoading(false);
    }
  };

  const handleLocalGmailProfile = async (profile: {
    email: string;
    name?: string;
    picture?: string;
    businessName?: string;
  }) => {
    setErrorMsg(null);
    setLoading(true);
    try {
      const session = await loginWithGoogleProfile(profile);
      setGmailModalOpen(false);
      onAuthenticated(session);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal login Gmail.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.brandWrap}>
          <Image
            source={require('../../asset/logokasir.png')}
            style={styles.logo}
            resizeMode="contain"
          />
          <Text style={styles.brandTitle}>ISZI</Text>
          <Text style={styles.brandSub}>Sahabat Usahamu • Cloud Sync + Mobile-First</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.formTitle}>
            {mode === 'login' ? 'Masuk Akun' : 'Daftar Usaha Baru'}
          </Text>

          {errorMsg ? (
            <View style={styles.errorBanner}>
              <FontAwesome5 name="exclamation-circle" size={14} color="#B91C1C" />
              <Text style={styles.errorText}>{errorMsg}</Text>
            </View>
          ) : null}

          {Platform.OS === 'web' ? (
            <View>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Masuk dengan Google atau Gmail"
                disabled={loading}
                onPress={handleWebGoogleSignIn}
                style={styles.googleBtn}
              >
                <FontAwesome5 name="google" size={16} color="#DC2626" />
                <Text style={styles.googleBtnText}>Masuk dengan Google (Cloud Sync)</Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => {
                  setErrorMsg(null);
                  setGmailModalOpen(true);
                }}
              >
                <Text style={styles.offlineLink}>Atau masuk Gmail mode offline</Text>
              </TouchableOpacity>
            </View>
          ) : hasNativeGoogleClient ? (
            <NativeGoogleOAuthButton
              disabled={loading}
              onSuccess={handleNativeGoogleCred}
              onError={(m) => setErrorMsg(m)}
              onFallbackLocal={() => {
                setErrorMsg(null);
                setGmailModalOpen(true);
              }}
            />
          ) : (
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Masuk dengan Google atau Gmail"
              disabled={loading}
              onPress={() => {
                setErrorMsg(null);
                setGmailModalOpen(true);
              }}
              style={styles.googleBtn}
            >
              <FontAwesome5 name="google" size={16} color="#DC2626" />
              <Text style={styles.googleBtnText}>Masuk dengan Google / Gmail</Text>
            </TouchableOpacity>
          )}

          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerLabel}>atau pakai email / ID lokal</Text>
            <View style={styles.dividerLine} />
          </View>

          {mode === 'login' ? (
            <View>
              <TextInput
                accessibilityLabel="Email atau ID Kasir"
                placeholder="Email atau Username Kasir"
                placeholderTextColor="#9CA3AF"
                autoCapitalize="none"
                keyboardType="email-address"
                value={loginId}
                onChangeText={setLoginId}
                style={styles.input}
              />
              <View style={styles.passWrap}>
                <TextInput
                  accessibilityLabel="Password Login"
                  placeholder="Password"
                  placeholderTextColor="#9CA3AF"
                  secureTextEntry={!showLoginPass}
                  value={loginPass}
                  onChangeText={setLoginPass}
                  style={[styles.input, styles.passInput]}
                />
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel="Tampilkan password"
                  onPress={() => setShowLoginPass((v) => !v)}
                  style={styles.eyeBtn}
                >
                  <FontAwesome5
                    name={showLoginPass ? 'eye-slash' : 'eye'}
                    size={16}
                    color="#9CA3AF"
                  />
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Masuk Sekarang"
                disabled={loading}
                onPress={handleLogin}
                style={styles.primaryBtn}
              >
                {loading ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryBtnText}>MASUK SEKARANG</Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => {
                  setErrorMsg(null);
                  setMode('register');
                }}
              >
                <Text style={styles.switchText}>
                  Belum punya akun? <Text style={styles.switchLink}>Daftar Gratis</Text>
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View>
              <TextInput
                accessibilityLabel="Nama Usaha"
                placeholder="Nama Usaha (ex: Warung Kopi)"
                placeholderTextColor="#9CA3AF"
                value={bizName}
                onChangeText={setBizName}
                style={styles.input}
              />
              <TextInput
                accessibilityLabel="Alamat Usaha"
                placeholder="Alamat Singkat"
                placeholderTextColor="#9CA3AF"
                value={bizAddress}
                onChangeText={setBizAddress}
                style={styles.input}
              />
              <TextInput
                accessibilityLabel="Email Login"
                placeholder="Email Login (ex: toko@gmail.com)"
                placeholderTextColor="#9CA3AF"
                autoCapitalize="none"
                keyboardType="email-address"
                value={regEmail}
                onChangeText={setRegEmail}
                style={styles.input}
              />
              <View style={styles.passWrap}>
                <TextInput
                  accessibilityLabel="Password Pendaftaran"
                  placeholder="Password (Min. 6 karakter)"
                  placeholderTextColor="#9CA3AF"
                  secureTextEntry={!showRegPass}
                  value={regPass}
                  onChangeText={setRegPass}
                  style={[styles.input, styles.passInput]}
                />
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel="Tampilkan password"
                  onPress={() => setShowRegPass((v) => !v)}
                  style={styles.eyeBtn}
                >
                  <FontAwesome5
                    name={showRegPass ? 'eye-slash' : 'eye'}
                    size={16}
                    color="#9CA3AF"
                  />
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Buat Akun"
                disabled={loading}
                onPress={handleRegister}
                style={[styles.primaryBtn, styles.greenBtn]}
              >
                {loading ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryBtnText}>BUAT AKUN</Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => {
                  setErrorMsg(null);
                  setMode('login');
                }}
              >
                <Text style={styles.switchText}>
                  Sudah punya akun? <Text style={styles.switchLink}>Login di sini</Text>
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        <Text style={styles.footer}>
          ISZI Firestore + Mobile-First • Data aman saat ganti HP
        </Text>
      </ScrollView>

      <Modal visible={gmailModalOpen} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Masuk Gmail (Mode Lokal)</Text>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Tutup modal Gmail"
                onPress={() => setGmailModalOpen(false)}
              >
                <FontAwesome5 name="times" size={18} color="#6B7280" />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalHint}>
              Mode cepat tanpa internet: data tersimpan di HP ini. Gunakan tombol Masuk dengan Google (Cloud Sync) di atas untuk sinkronisasi otomatis ke Firestore saat ganti HP.
            </Text>
            <TextInput
              accessibilityLabel="Alamat Gmail"
              placeholder="nama@gmail.com"
              placeholderTextColor="#9CA3AF"
              autoCapitalize="none"
              keyboardType="email-address"
              value={gmailInput}
              onChangeText={setGmailInput}
              style={styles.input}
            />
            <TextInput
              accessibilityLabel="Nama Usaha Gmail"
              placeholder="Nama Usaha (opsional)"
              placeholderTextColor="#9CA3AF"
              value={gmailBizName}
              onChangeText={setGmailBizName}
              style={styles.input}
            />
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Lanjutkan dengan Gmail"
              onPress={() =>
                handleLocalGmailProfile({
                  email: gmailInput,
                  businessName: gmailBizName || undefined,
                })
              }
              style={styles.primaryBtn}
            >
              <Text style={styles.primaryBtnText}>LANJUTKAN MODE LOKAL</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F4F4F5' },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 32,
    alignItems: 'center',
  },
  brandWrap: { alignItems: 'center', marginBottom: 24 },
  logo: { width: 80, height: 80, borderRadius: 40, marginBottom: 10 },
  brandTitle: { fontSize: 30, fontWeight: '800', color: '#1F2937' },
  brandSub: { fontSize: 13, color: '#6B7280', marginTop: 2 },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  formTitle: {
    fontSize: 19,
    fontWeight: '700',
    color: '#1F2937',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    paddingBottom: 10,
    marginBottom: 14,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEE2E2',
    borderColor: '#FCA5A5',
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    marginBottom: 12,
  },
  errorText: { color: '#B91C1C', fontSize: 12, flex: 1 },
  googleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 12,
    paddingVertical: 12,
    marginBottom: 8,
  },
  googleBtnText: { fontSize: 14, fontWeight: '700', color: '#374151' },
  offlineLink: {
    textAlign: 'center',
    fontSize: 11,
    color: '#6B7280',
    textDecorationLine: 'underline',
    marginBottom: 12,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
  },
  dividerLine: { flex: 1, height: 1, backgroundColor: '#E5E7EB' },
  dividerLabel: { fontSize: 11, color: '#9CA3AF' },
  input: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: '#111827',
    marginBottom: 10,
    backgroundColor: '#FFFFFF',
  },
  passWrap: { position: 'relative' },
  passInput: { paddingRight: 44 },
  eyeBtn: { position: 'absolute', right: 14, top: 14 },
  primaryBtn: {
    backgroundColor: '#2563EB',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 14,
  },
  greenBtn: { backgroundColor: '#16A34A' },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
  switchText: { textAlign: 'center', fontSize: 13, color: '#4B5563' },
  switchLink: { color: '#2563EB', fontWeight: '700' },
  footer: { marginTop: 20, fontSize: 11, color: '#9CA3AF', textAlign: 'center' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  modalTitle: { fontSize: 17, fontWeight: '700', color: '#111827' },
  modalHint: { fontSize: 12, color: '#4B5563', marginBottom: 14, lineHeight: 18 },
});
