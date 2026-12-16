/**
 * Authentication Service
 * Handles user login, registration, logout, and session restore
 * against the BinaJiwa backend (/auth/*).
 */

import { apiRequest, sessionStore, ApiError } from './apiClient';
import { supabase } from '../utils/supabase';

// Role di UI ('user' | 'doctor') <-> role di backend ('USER' | 'PSYCHOLOGIST' | 'ADMIN')
const ROLE_TO_API = { user: 'USER', doctor: 'PSYCHOLOGIST' };
const ROLE_FROM_API = { USER: 'user', PSYCHOLOGIST: 'doctor', ADMIN: 'admin' };

// Pesan error Supabase Auth -> Bahasa Indonesia
const AUTH_ERROR_MESSAGES = {
  'Invalid login credentials': 'Email atau kata sandi salah.',
  'Email not confirmed': 'Email belum dikonfirmasi. Silakan cek kotak masuk email Anda.',
  'User already registered': 'Email sudah terdaftar. Silakan masuk.',
  'Unsupported provider: provider is not enabled': 'Provider login Google belum diaktifkan di dashboard Supabase.',
  'Provider (issuer "https://accounts.google.com") is not enabled': 'Provider login Google belum diaktifkan di dashboard Supabase.',
};

function translateError(err) {
  if (err instanceof ApiError && AUTH_ERROR_MESSAGES[err.message]) {
    return new ApiError(AUTH_ERROR_MESSAGES[err.message], err.status);
  }
  if (err instanceof ApiError && err.status === 429) {
    return new ApiError('Terlalu banyak percobaan. Silakan tunggu beberapa saat.', 429);
  }
  return err;
}

function toUser(profile, email) {
  return {
    id: profile.id_user,
    email,
    name: profile.nama_lengkap,
    username: profile.username,
    role: ROLE_FROM_API[profile.role] || 'user',
    avatar: profile.foto_profil || undefined,
    city: profile.kota || undefined,
  };
}

// Username wajib unik di backend: ambil dari email + akhiran acak.
function generateUsername(email) {
  const base = email.split('@')[0].replace(/[^a-zA-Z0-9_.]/g, '').slice(0, 40) || 'user';
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${base}_${suffix}`;
}

async function fetchProfile(accessToken) {
  return apiRequest('/auth/me', { token: accessToken });
}

export const loginService = async ({ email, password, role, rememberMe = true }) => {
  if (!email || !password) {
    throw new Error('Email dan kata sandi wajib diisi.');
  }

  try {
    const session = await apiRequest('/auth/login', {
      method: 'POST',
      auth: false,
      body: { email: email.trim(), password },
    });
    const profile = await fetchProfile(session.access_token);
    const user = toUser(profile, session.user.email);

    // Akun ber-role USER yang masuk lewat tab Mitra Psikolog diarahkan ke onboarding psikolog.
    // Begitu juga pendaftar yang masih punya proses onboarding berjalan.
    const isPendingPsychologist = consumePendingPsychologistEmail(session.user.email);
    let shouldGoOnboarding = profile.role === 'USER' && (role === 'doctor' || isPendingPsychologist);
    if (!shouldGoOnboarding && profile.role === 'USER') {
      shouldGoOnboarding = await hasUnfinishedPsychologistOnboarding(session.access_token);
    }

    sessionStore.set(
      { access_token: session.access_token, refresh_token: session.refresh_token, user },
      rememberMe
    );
    return shouldGoOnboarding ? { ...user, redirectTo: '/onboarding-psikolog' } : user;
  } catch (err) {
    throw translateError(err);
  }
};

/**
 * Inisialisasi proses autentikasi OAuth Google via Supabase.
 * Melakukan pre-flight test agar error konfigurasi dapat ditangani dengan ramah.
 */
const OAUTH_ROLE_KEY = 'jiwara_oauth_role';
const OAUTH_INTENT_TTL_MS = 10 * 60 * 1000;
const PENDING_PSYCHOLOGIST_EMAIL_KEY = 'jiwara_pending_psychologist_email';

// Niat daftar sebagai psikolog disimpan sampai callback memutuskan tujuan.
// Nilai lama (string 'doctor') tetap diterima supaya sesi yang sedang jalan
// saat deploy tidak rusak.
function setOAuthIntent(role) {
  if (role !== 'doctor') {
    sessionStorage.removeItem(OAUTH_ROLE_KEY);
    return;
  }
  sessionStorage.setItem(
    OAUTH_ROLE_KEY,
    JSON.stringify({ role: 'doctor', at: Date.now() })
  );
}

function readOAuthIntent() {
  const raw = sessionStorage.getItem(OAUTH_ROLE_KEY);
  if (!raw) return null;
  if (raw === 'doctor') return 'doctor';
  try {
    const parsed = JSON.parse(raw);
    if (!parsed?.at || Date.now() - parsed.at > OAUTH_INTENT_TTL_MS) {
      sessionStorage.removeItem(OAUTH_ROLE_KEY);
      return null;
    }
    return parsed.role === 'doctor' ? 'doctor' : null;
  } catch {
    sessionStorage.removeItem(OAUTH_ROLE_KEY);
    return null;
  }
}

export const clearOAuthIntent = () => sessionStorage.removeItem(OAUTH_ROLE_KEY);

function setPendingPsychologistEmail(email) {
  if (!email) return;
  localStorage.setItem(PENDING_PSYCHOLOGIST_EMAIL_KEY, email.trim().toLowerCase());
}

function consumePendingPsychologistEmail(email) {
  if (!email) return false;
  const saved = localStorage.getItem(PENDING_PSYCHOLOGIST_EMAIL_KEY);
  if (saved && saved === email.trim().toLowerCase()) {
    localStorage.removeItem(PENDING_PSYCHOLOGIST_EMAIL_KEY);
    return true;
  }
  return false;
}

async function hasUnfinishedPsychologistOnboarding(accessToken) {
  try {
    const onboarding = await apiRequest('/psychologists/me/onboarding', { token: accessToken });
    return ['DRAFT', 'PENDING', 'REJECTED'].includes(onboarding?.status);
  } catch {
    return false;
  }
}

export const loginWithGoogle = async ({ role = 'user' } = {}) => {
  setOAuthIntent(role);
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${window.location.origin}/auth/callback`,
      skipBrowserRedirect: true,
      queryParams: {
        access_type: 'offline',
        prompt: 'consent',
      },
    },
  });

  if (error) {
    throw translateError(error);
  }

  if (!data?.url) {
    throw new Error('Gagal mendapatkan URL otentikasi Google dari Supabase.');
  }

  // Pre-flight check URL untuk memverifikasi apakah provider Google sudah aktif di Supabase
  try {
    const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
    const checkRes = await fetch(data.url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        ...(supabaseKey && { apikey: supabaseKey }),
      },
    });
    if (!checkRes.ok) {
      const errorJson = await checkRes.json().catch(() => null);
      const msg = errorJson?.msg || errorJson?.error_description || errorJson?.message || '';
      if (
        msg.includes('Unsupported provider') ||
        msg.includes('provider is not enabled') ||
        msg.includes('provider_disabled')
      ) {
        const customErr = new Error('PROVIDER_DISABLED');
        customErr.code = 'PROVIDER_DISABLED';
        customErr.rawMessage = msg;
        throw customErr;
      }
    }
  } catch (err) {
    if (err.code === 'PROVIDER_DISABLED') {
      throw err;
    }
    // Jika bukan error provider disabled (misal CORS saat redirect normal), abaikan dan lanjutkan navigasi
  }

  // Arahkan browser ke Google OAuth
  window.location.href = data.url;
  return data;
};

/**
 * Dipanggil di halaman /auth/callback setelah user login via Google
 * dan dialihkan kembali ke aplikasi.
 */
export const handleOAuthCallback = async () => {
  const params = new URLSearchParams(window.location.search);
  const code = params.get('code');

  let session = null;
  if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) throw translateError(error);
    session = data.session;
  }

  if (!session) {
    const { data } = await supabase.auth.getSession();
    session = data?.session;
  }

  if (!session) {
    // Beri beberapa jeda sejenak untuk parsing hash fragment dari Supabase
    for (let i = 0; i < 4; i++) {
      await new Promise((resolve) => setTimeout(resolve, 400));
      const { data } = await supabase.auth.getSession();
      if (data?.session) {
        session = data.session;
        break;
      }
    }
  }

  if (!session?.access_token) {
    throw new Error('Sesi autentikasi Google tidak ditemukan atau telah kedaluwarsa.');
  }

  let profile;
  try {
    profile = await fetchProfile(session.access_token);
  } catch (err) {
    console.warn('Percobaan pertama ambil profil setelah OAuth gagal, mencoba ulang...', err);
    await new Promise((resolve) => setTimeout(resolve, 800));
    profile = await fetchProfile(session.access_token);
  }

  const user = toUser(profile, session.user.email);
  const oauthRole = readOAuthIntent();
  const isPendingPsychologist = consumePendingPsychologistEmail(session.user.email);
  let shouldGoOnboarding = profile.role === 'USER' && (oauthRole === 'doctor' || isPendingPsychologist);
  if (!shouldGoOnboarding && profile.role === 'USER') {
    shouldGoOnboarding = await hasUnfinishedPsychologistOnboarding(session.access_token);
  }

  sessionStore.set(
    {
      access_token: session.access_token,
      refresh_token: session.refresh_token,
      user,
    },
    true
  );

  return shouldGoOnboarding ? { ...user, redirectTo: '/onboarding-psikolog' } : user;
};


/**
 * Hasil: user (langsung masuk), atau { needsEmailConfirmation: true, email }
 * bila Supabase mewajibkan konfirmasi email terlebih dahulu.
 */
export const registerService = async ({ name, email, password, role }) => {
  if (!name || !email || !password) {
    throw new Error('Lengkapi seluruh bidang pendaftaran yang diperlukan.');
  }

  try {
    const session = await apiRequest('/auth/register', {
      method: 'POST',
      auth: false,
      body: {
        email: email.trim(),
        password,
        nama_lengkap: name.trim(),
        username: generateUsername(email.trim()),
        role: ROLE_TO_API[role] || 'USER',
      },
    });

    if (session.needs_email_confirmation || !session.access_token) {
      if (role === 'doctor') {
        setPendingPsychologistEmail(email);
      } else {
        localStorage.removeItem(PENDING_PSYCHOLOGIST_EMAIL_KEY);
      }
      return { needsEmailConfirmation: true, email: session.user.email, role };
    }

    localStorage.removeItem(PENDING_PSYCHOLOGIST_EMAIL_KEY);

    const profile = await fetchProfile(session.access_token);
    const user = toUser(profile, session.user.email);
    sessionStore.set(
      { access_token: session.access_token, refresh_token: session.refresh_token, user },
      true
    );
    return user;
  } catch (err) {
    throw translateError(err);
  }
};

export const logoutService = async () => {
  const session = sessionStore.get();
  sessionStore.clear();
  if (!session?.access_token) return true;
  try {
    await apiRequest('/auth/logout', { method: 'POST', token: session.access_token });
  } catch {
    // Token mungkin sudah kedaluwarsa — sesi lokal tetap dihapus.
  }
  return true;
};

// User yang tersimpan dari sesi sebelumnya (tanpa request ke server).
export const getCachedUser = () => sessionStore.get()?.user || null;

// Validasi sesi tersimpan ke backend dan ambil profil terbaru. null bila tidak ada/invalid.
export const restoreSession = async () => {
  const session = sessionStore.get();
  if (!session?.access_token) return null;
  try {
    const profile = await apiRequest('/auth/me');
    const user = toUser(profile, session.user?.email);
    sessionStore.update({ user });
    return user;
  } catch (err) {
    // Hanya hapus sesi bila memang ditolak server, bukan karena backend sedang mati.
    if (err instanceof ApiError && err.status === 401) {
      sessionStore.clear();
      return null;
    }
    return session.user || null;
  }
};

/** Refresh /auth/me dan sinkronkan role terbaru (mis. setelah admin menyetujui verifikasi psikolog). */
export const refreshCurrentUser = async () => restoreSession();

/**
  * Memperbarui informasi profil pengguna (nama, foto profil, dll)
  * di backend dan memperbarui sesi lokal sessionStore.
  */
export const updateProfileService = async (updateData) => {
  const session = sessionStore.get();
  const currentUser = getCachedUser() || {};

  // Persiapkan user object lokal
  const updatedUserLocally = {
    ...currentUser,
    ...(updateData.name !== undefined && { name: updateData.name }),
    ...(updateData.avatar !== undefined && { avatar: updateData.avatar || undefined }),
    ...(updateData.city !== undefined && { city: updateData.city }),
  };

  if (!session?.access_token) {
    sessionStore.update({ user: updatedUserLocally });
    return updatedUserLocally;
  }

  try {
    const payload = {};
    if (updateData.name !== undefined) payload.nama_lengkap = updateData.name;
    if (updateData.avatar !== undefined) payload.foto_profil = updateData.avatar || null;
    if (updateData.city !== undefined) payload.kota = updateData.city;

    const profile = await apiRequest('/profiles/me', {
      method: 'PATCH',
      token: session.access_token,
      body: payload,
    });

    const updatedUser = toUser(profile, session.user?.email || currentUser.email);
    if (updateData.avatar !== undefined) {
      updatedUser.avatar = updateData.avatar || undefined;
    }
    sessionStore.update({ user: updatedUser });
    return updatedUser;
  } catch (err) {
    // Hanya simpan lokal bila backend tidak bisa dihubungi; penolakan server (mis. validasi) diteruskan.
    if (!(err instanceof ApiError) || err.status !== 0) throw err;
    console.warn('Backend offline, profil hanya diperbarui lokal:', err);
    sessionStore.update({ user: updatedUserLocally });
    return updatedUserLocally;
  }
};

