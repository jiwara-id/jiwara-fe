/**
 * Events & Workshop Service
 * Daftar event & pendaftaran peserta. Event dibuat dan dikelola admin (lihat adminService).
 * Waktu ditampilkan dan diinput dalam WIB.
 */

import { apiRequest, ApiError } from './apiClient';

export const listUpcomingEvents = async () => apiRequest('/events?upcoming_only=true&limit=100');
// Landing page anonim: endpoint ini tanpa login dan tanpa data pribadi.
export const listPublicEvents = async ({ limit = 3 } = {}) =>
  apiRequest(`/events/public?limit=${limit}`, { auth: false });
export const listMyRegistrations = async () => apiRequest('/events/me/registrations');
export const getEvent = async (eventId) => apiRequest(`/events/${eventId}`);

export const registerEvent = async (eventId) => {
  try {
    return await apiRequest(`/events/${eventId}/register`, { method: 'POST' });
  } catch (err) {
    if (err instanceof ApiError && err.status === 409 && /exclusion|penuh/i.test(err.message)) {
      throw new ApiError('Maaf, kursi untuk event ini baru saja penuh.', 409);
    }
    throw err;
  }
};

export const cancelRegistration = async (eventId) =>
  apiRequest(`/events/${eventId}/registration`, { method: 'PATCH', body: { status: 'CANCELLED' } });

// --- Pengajuan Proposal Event (in-system) -------------------------------------

export const EVENT_IMAGE_BUCKET = 'events';
export const EVENT_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
export const EVENT_IMAGE_MAX_BYTES = 5 * 1024 * 1024;

export const PROPOSAL_STATUS = {
  DRAFT: { label: 'Draf', cls: 'cream' },
  SUBMITTED: { label: 'Menunggu Review', cls: 'clay' },
  APPROVED: { label: 'Disetujui', cls: 'green' },
  REJECTED: { label: 'Ditolak', cls: 'red' },
  CANCELLED: { label: 'Dibatalkan', cls: 'muted' },
};

export const createEventProposal = async (data) =>
  apiRequest('/event-proposals', { method: 'POST', body: data });

export const listMyEventProposals = async ({ status = '', limit = 20, offset = 0 } = {}) => {
  const params = new URLSearchParams({ limit: String(limit), offset: String(offset) });
  if (status) params.set('status', status);
  return apiRequest(`/event-proposals/me?${params}`);
};

export const getMyEventProposal = async (proposalId) =>
  apiRequest(`/event-proposals/${proposalId}`);

export const updateEventProposal = async (proposalId, data) =>
  apiRequest(`/event-proposals/${proposalId}`, { method: 'PATCH', body: data });

export const submitEventProposal = async (proposalId) =>
  apiRequest(`/event-proposals/${proposalId}/submit`, { method: 'POST' });

export const cancelEventProposal = async (proposalId) =>
  apiRequest(`/event-proposals/${proposalId}/cancel`, { method: 'POST' });

// --- Format -----------------------------------------------------------------

const fmt = (options) => new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', ...options });
const dayFmt = fmt({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const shortDayFmt = fmt({ weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
const timeFmt = fmt({ hour: '2-digit', minute: '2-digit' });
const dateKeyFmt = fmt({ year: 'numeric', month: '2-digit', day: '2-digit' });

const sameDay = (a, b) => dateKeyFmt.format(a) === dateKeyFmt.format(b);

/** "Sabtu, 2 November 2026" */
export const formatEventDay = (iso) => dayFmt.format(new Date(iso));

/** "09.00–12.00 WIB" (atau rentang tanggal bila beda hari) */
export const formatEventTime = (startIso, endIso) => {
  const start = new Date(startIso);
  const end = new Date(endIso);
  if (sameDay(start, end)) return `${timeFmt.format(start)}–${timeFmt.format(end)} WIB`;
  return `${timeFmt.format(start)} WIB s.d. ${shortDayFmt.format(end)} ${timeFmt.format(end)} WIB`;
};

/** "Min, 24 Nov 2026 • 14.00 WIB" */
export const formatEventShort = (iso) => `${shortDayFmt.format(new Date(iso))} • ${timeFmt.format(new Date(iso))} WIB`;

export const formatDuration = (startIso, endIso) => {
  const minutes = Math.round((new Date(endIso) - new Date(startIso)) / 60000);
  if (minutes < 60) return `${minutes} menit`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} jam ${m} menit` : `${h} jam`;
};

const rupiah = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });
export const formatPrice = (harga) => (Number(harga) > 0 ? rupiah.format(Number(harga)) : 'Gratis');
export const isFree = (event) => !(Number(event.harga) > 0);

/**
 * Ubah link halaman Google Drive menjadi link gambar langsung yang bisa dipakai <img>.
 * ".../file/d/<ID>/view", ".../open?id=<ID>", ".../uc?id=<ID>" -> lh3.googleusercontent.com/d/<ID>
 * URL lain dikembalikan apa adanya. File Drive harus dibagikan "Siapa saja yang memiliki link".
 */
export const normalizeImageUrl = (url) => {
  const value = (url || '').trim();
  if (!/^https?:\/\/(drive|docs)\.google\.com\//i.test(value)) return value;
  const id = value.match(/\/d\/([\w-]{10,})/)?.[1] || value.match(/[?&]id=([\w-]{10,})/)?.[1];
  return id ? `https://lh3.googleusercontent.com/d/${id}=w1200` : value;
};

/** Inisial nama untuk avatar penyelenggara (mengabaikan gelar seperti "M.Psi."). */
export const initialsOf = (name = '') =>
  name
    .split(',')[0]
    .split(/\s+/)
    .filter((w) => w && !w.endsWith('.'))
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('') || 'BJ';

// --- Input datetime-local (WIB) <-> ISO --------------------------------------

/** '2026-11-02T09:00' (dianggap WIB) -> '2026-11-02T09:00:00+07:00' */
export const wibInputToIso = (value) => (value ? `${value}:00+07:00` : null);

/** ISO -> '2026-11-02T09:00' dalam WIB, untuk mengisi <input type="datetime-local"> */
export const isoToWibInput = (iso) => {
  if (!iso) return '';
  return new Date(new Date(iso).getTime() + 7 * 3600 * 1000).toISOString().slice(0, 16);
};
