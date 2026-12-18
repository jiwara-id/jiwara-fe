# Jiwara Frontend

Antarmuka web Jiwara untuk check-in mood harian, komunitas anonim, konsultasi psikolog, dan event kesehatan mental.

Produksi: `https://www.jiwara.web.id`

## Fitur per peran

**Pengguna**

- Beranda dengan ringkasan mood dan jadwal terdekat.
- Check-in mood dengan catatan opsional dan feedback dari AI.
- Komunitas anonim: tulis cerita, balas, beri peluk, lapor konten.
- Direktori psikolog terverifikasi dengan peta, filter kota, dan tarif.
- Booking sesi, pembayaran simulasi, dan riwayat janji temu.
- Chat dengan psikolog. Daftar percakapan dan isi pesan diperbarui berkala.
- Event dan workshop, termasuk pendaftaran event berbayar.
- Notifikasi dalam aplikasi dengan lencana jumlah belum dibaca.
- Halaman bantuan krisis yang bisa dibuka tanpa login.

**Psikolog**

- Onboarding praktik: data profesional, alamat, tarif, dan jadwal mingguan.
- Panel praktik untuk melihat janji temu masuk, mengonfirmasi, dan menutup sesi.
- Catatan sesi privat per janji temu. Catatan hanya terlihat oleh psikolog yang menulisnya.
- Balas chat klien.

**Admin**

- Verifikasi psikolog.
- Review pengajuan event dari pengguna.
- Kelola event, pembayaran, dan laporan moderasi.

## Stack

- React 19 dengan React Compiler
- Vite
- React Router 7
- Supabase JS untuk login dan konfigurasi Google OAuth
- Leaflet dan OpenStreetMap untuk peta psikolog
- lucide-react untuk ikon
- PWA lewat `public/manifest.webmanifest`

## Menjalankan secara lokal

Butuh Node 22.

```bash
cd jiwara-fe
npm install
cp .env.example .env
npm run dev
```

Buka alamat yang ditampilkan Vite, biasanya `http://localhost:5173`.

Perintah lain:

```bash
npm run build     # build produksi ke dist/
npm run preview   # cek hasil build
npm run lint      # eslint
```

## Variabel environment

| Variabel | Wajib | Keterangan |
| --- | --- | --- |
| `VITE_API_URL` | ya | URL backend, misalnya `http://localhost:8000` |
| `VITE_SUPABASE_URL` | ya | URL project Supabase, dipakai untuk sesi login dan Google OAuth |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | ya | anon atau publishable key |
| `VITE_PROPOSAL_EMAIL` | opsional | email tujuan tombol pengajuan kolaborasi event |
| `VITE_MAP_TILE_URL` | opsional | tile peta, default OpenStreetMap |

Hanya kunci publik yang boleh ada di frontend. `service_role` dan secret lain tidak dipakai di repo ini.

## Struktur folder

```
src/
  auth/        halaman dan form login, register, Google OAuth
  components/  komponen per domain: dashboard, komunitas, events, psikolog, admin, payment
  context/     auth, navigasi dashboard, toast
  pages/       satu file per halaman
  routes/      definisi rute dan guard
  service/     pemanggilan API per domain
  styles/      CSS halaman dan komponen
  utils/       helper Supabase, format tanggal, peta, validasi
```

Semua pemanggilan backend lewat `src/service/apiClient.js`. File itu menambahkan token, menangani refresh, dan menyeragamkan pesan error.

## Alur utama

1. **Login.** Email dan password diproses backend. Google OAuth memakai Supabase lalu mengembalikan sesi ke aplikasi lewat `/auth/callback`.
2. **Check-in mood.** Setelah memilih mood dan menulis catatan, frontend memanggil endpoint feedback sekali per check-in. Kalau AI tidak tersedia, jawaban fallback tetap ditampilkan.
3. **Komunitas.** Pengguna menulis dengan persona anonim. Nama persona dibuat lewat tombol acak, tidak bisa diketik bebas.
4. **Booking psikolog.** Pilih psikolog, pilih slot dari jadwal, isi catatan, lalu lanjut ke pembayaran. Slot yang bentrok ditolak backend dan ditampilkan sebagai pesan yang jelas.
5. **Chat.** Setelah sesi terkonfirmasi, percakapan dibuka di `/pesan`. Halaman mengambil daftar percakapan tiap 15 detik dan isi percakapan tiap 5 detik, jadi pesan baru muncul tanpa memuat ulang halaman.
6. **Catatan sesi.** Psikolog menulis catatan dari halaman janji temu. Klien tidak pernah menerima isi catatan, termasuk saat membuka detail janji temu.
7. **Event.** Daftar event, detail, pendaftaran, dan pengajuan event dari pengguna. Peserta event berbayar baru aktif setelah pembayaran lunas.

## Coba dalam 5 menit

Masuk dengan akun juri yang diberikan panitia, lalu ikuti urutan ini:

1. Beranda, lihat ringkasan mood dan jadwal terdekat.
2. Check-in mood, baca feedback yang muncul.
3. Buka Komunitas, buka satu cerita, beri peluk, dan lihat balasan.
4. Buka Psikolog, cek peta dan detail salah satu psikolog.
5. Buka Janji Temu, lihat status sesi dan pesan.
6. Klik ikon lonceng, buka notifikasi.
7. Kalau memakai akun psikolog: buka Janji Temu, pilih tab riwayat, dan lihat catatan sesi.

## Catatan build dan lint

- `npm run build` lolos.
- Ada satu peringatan ukuran chunk di atas 500 kB. Penyebabnya bundle utama belum dipecah per rute.
- `npm run lint` masih menyisakan peringatan lama di `ProfilPsikologPage.jsx` dan aturan `react-hooks/purity` di `DashboardPage.jsx`. Keduanya tidak memblokir build dan tidak memengaruhi fitur.

## Deployment

Frontend di-deploy di Vercel. `vercel.json` mengarahkan semua rute ke `index.html` supaya React Router bekerja saat halaman dimuat langsung, misalnya `/janji-temu` atau `/komunitas/<id>`.
