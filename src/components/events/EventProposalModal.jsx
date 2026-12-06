import { useState, useRef } from 'react';
import { Upload, Save, Send, Ban, AlertCircle, CheckCircle2, Clock } from 'lucide-react';
import BottomSheetModal from '../common/BottomSheetModal';
import {
  EVENT_IMAGE_BUCKET,
  EVENT_IMAGE_MAX_BYTES,
  EVENT_IMAGE_TYPES,
  PROPOSAL_STATUS,
  cancelEventProposal,
  createEventProposal,
  formatEventDay,
  formatEventTime,
  isoToWibInput,
  normalizeImageUrl,
  submitEventProposal,
  updateEventProposal,
  wibInputToIso,
} from '../../service/eventService';
import { uploadFile } from '../../service/storageService';
import { useToast } from '../../context/ToastContext';

const emptyForm = {
  judul: '',
  penyelenggara: '',
  penyelenggara_info: '',
  deskripsi: '',
  gambar_url: '',
  tanggal_mulai: '',
  tanggal_selesai: '',
  batas_pendaftaran: '',
  type: 'ONLINE',
  lokasi: '',
  link_meeting: '',
  harga: '0',
  kapasitas: '',
  kontak_email: '',
  kontak_telepon: '',
};

const toForm = (p) => ({
  judul: p.judul || '',
  penyelenggara: p.penyelenggara || '',
  penyelenggara_info: p.penyelenggara_info || '',
  deskripsi: p.deskripsi || '',
  gambar_url: p.gambar_url || '',
  tanggal_mulai: isoToWibInput(p.tanggal_mulai),
  tanggal_selesai: isoToWibInput(p.tanggal_selesai),
  batas_pendaftaran: isoToWibInput(p.batas_pendaftaran),
  type: p.type || 'ONLINE',
  lokasi: p.lokasi || '',
  link_meeting: p.link_meeting || '',
  harga: String(Number(p.harga) || 0),
  kapasitas: p.kapasitas ? String(p.kapasitas) : '',
  kontak_email: p.kontak_email || '',
  kontak_telepon: p.kontak_telepon || '',
});

const isHttpUrl = (val) => /^https?:\/\//i.test((val || '').trim());

export default function EventProposalModal({ proposal, user, onClose, onSaved }) {
  const { showToast } = useToast();
  const posterInputRef = useRef(null);

  const status = proposal?.status || 'DRAFT';
  const canEdit = !proposal || status === 'DRAFT' || status === 'REJECTED';
  const canCancel = Boolean(proposal) && ['DRAFT', 'SUBMITTED', 'REJECTED'].includes(status);

  const [form, setForm] = useState(() =>
    proposal
      ? toForm(proposal)
      : {
          ...emptyForm,
          penyelenggara: user?.name || '',
          kontak_email: user?.email || '',
        }
  );
  const [busy, setBusy] = useState(false);
  const [uploadingPoster, setUploadingPoster] = useState(false);
  const [error, setError] = useState('');

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setError('');
  };

  const handleUploadPoster = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!EVENT_IMAGE_TYPES.includes(file.type)) {
      setError('Format poster harus PNG, JPG, atau WEBP.');
      return;
    }
    if (file.size > EVENT_IMAGE_MAX_BYTES) {
      setError('Ukuran poster maksimal 5 MB.');
      return;
    }
    setUploadingPoster(true);
    setError('');
    try {
      const url = await uploadFile(EVENT_IMAGE_BUCKET, file);
      setForm((f) => ({ ...f, gambar_url: url }));
      showToast('Poster event berhasil diunggah.');
    } catch (err) {
      setError(err.message || 'Gagal mengunggah poster.');
    } finally {
      setUploadingPoster(false);
    }
  };

  const validateAndBuildPayload = () => {
    if (form.judul.trim().length < 3) return { err: 'Judul event minimal 3 karakter.' };
    if (form.penyelenggara.trim().length < 2) return { err: 'Nama penyelenggara minimal 2 karakter.' };
    if (!form.tanggal_mulai || !form.tanggal_selesai) return { err: 'Isi waktu mulai dan waktu selesai.' };

    const startIso = wibInputToIso(form.tanggal_mulai);
    const endIso = wibInputToIso(form.tanggal_selesai);
    const startMs = new Date(startIso).getTime();
    const endMs = new Date(endIso).getTime();

    if (startMs <= Date.now()) return { err: 'Tanggal mulai harus di masa depan.' };
    if (endMs <= startMs) return { err: 'Waktu selesai harus setelah waktu mulai.' };

    let deadlineIso = null;
    if (form.batas_pendaftaran) {
      deadlineIso = wibInputToIso(form.batas_pendaftaran);
      if (new Date(deadlineIso).getTime() > startMs) {
        return { err: 'Batas pendaftaran tidak boleh setelah waktu mulai event.' };
      }
    }

    if (form.type === 'OFFLINE' && !form.lokasi.trim()) {
      return { err: 'Lokasi wajib diisi untuk event tatap muka (OFFLINE).' };
    }

    const hargaNum = Number(form.harga || 0);
    if (Number.isNaN(hargaNum) || hargaNum < 0) {
      return { err: 'Harga tiket minimal 0.' };
    }

    const kapNum = form.kapasitas ? Number(form.kapasitas) : null;
    if (kapNum !== null && (Number.isNaN(kapNum) || kapNum <= 0)) {
      return { err: 'Kapasitas peserta harus lebih dari 0.' };
    }

    const posterUrl = normalizeImageUrl(form.gambar_url);
    if (posterUrl && !isHttpUrl(posterUrl)) {
      return { err: 'URL poster harus diawali http:// atau https://.' };
    }

    const meetUrl = form.link_meeting.trim();
    if (meetUrl && !isHttpUrl(meetUrl)) {
      return { err: 'Link meeting harus diawali http:// atau https://.' };
    }

    return {
      payload: {
        judul: form.judul.trim(),
        penyelenggara: form.penyelenggara.trim(),
        penyelenggara_info: form.penyelenggara_info.trim() || null,
        deskripsi: form.deskripsi.trim() || null,
        gambar_url: posterUrl || null,
        tanggal_mulai: startIso,
        tanggal_selesai: endIso,
        batas_pendaftaran: deadlineIso,
        type: form.type,
        lokasi: form.lokasi.trim() || null,
        link_meeting: meetUrl || null,
        harga: hargaNum,
        kapasitas: kapNum,
        kontak_email: form.kontak_email.trim() || null,
        kontak_telepon: form.kontak_telepon.trim() || null,
      },
    };
  };

  const handleSave = async (shouldSubmit) => {
    setError('');
    const { err, payload } = validateAndBuildPayload();
    if (err) {
      setError(err);
      return;
    }

    setBusy(true);
    try {
      let saved = proposal
        ? await updateEventProposal(proposal.id_proposal, payload)
        : await createEventProposal(payload);
      if (shouldSubmit) {
        saved = await submitEventProposal(saved.id_proposal);
        showToast('Proposal event dikirim untuk ditinjau admin!');
      } else {
        showToast('Draf proposal event tersimpan.');
      }
      onSaved(saved);
      onClose();
    } catch (apiErr) {
      setError(apiErr.message || 'Gagal memproses proposal event.');
    } finally {
      setBusy(false);
    }
  };

  const handleCancelProposal = async () => {
    if (!proposal || busy) return;
    setBusy(true);
    setError('');
    try {
      const updated = await cancelEventProposal(proposal.id_proposal);
      showToast('Proposal event dibatalkan.');
      onSaved(updated);
      onClose();
    } catch (apiErr) {
      setError(apiErr.message || 'Gagal membatalkan proposal.');
    } finally {
      setBusy(false);
    }
  };

  const meta = PROPOSAL_STATUS[status] || PROPOSAL_STATUS.DRAFT;

  return (
    <BottomSheetModal
      isOpen
      onClose={onClose}
      title={proposal ? 'Detail Proposal Event' : 'Ajukan Event & Workshop'}
      subtitle={proposal ? `${formatEventDay(proposal.tanggal_mulai)} · ${formatEventTime(proposal.tanggal_mulai, proposal.tanggal_selesai)}` : 'Lengkapi detail acara untuk ditinjau tim Jiwara.'}
      maxWidth={640}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {proposal && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
            <span className={`jw-badge ${meta.cls}`}>{meta.label}</span>
            {proposal.id_event && (
              <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--green)' }}>
                Event ID dibuat (#{String(proposal.id_event).slice(0, 8)})
              </span>
            )}
          </div>
        )}

        {status === 'REJECTED' && proposal?.catatan_admin && (
          <div className="jw-alert error">
            <span>
              <strong>Alasan ditolak:</strong> {proposal.catatan_admin}. Kamu bisa mengedit lalu mengajukan ulang.
            </span>
          </div>
        )}

        {status === 'APPROVED' && (
          <div className="jw-alert success">
            <span style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
              <CheckCircle2 size={17} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>
                <strong>Proposal disetujui!</strong> Event sedang disiapkan oleh admin (berstatus Draf) dan belum tampil di daftar event publik sampai dipublikasikan.
              </span>
            </span>
          </div>
        )}

        {status === 'SUBMITTED' && (
          <div className="jw-alert warning">
            <span style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
              <Clock size={17} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>Proposal sedang ditinjau admin dan tidak dapat diedit sementara.</span>
            </span>
          </div>
        )}

        <div>
          <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>Judul event *</label>
          <input
            className="jw-input"
            value={form.judul}
            onChange={set('judul')}
            placeholder="Contoh: Webinar Mengelola Burnout dengan Sehat"
            maxLength={200}
            disabled={!canEdit}
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 10 }}>
          <div>
            <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>Penyelenggara *</label>
            <input
              className="jw-input"
              value={form.penyelenggara}
              onChange={set('penyelenggara')}
              placeholder="Nama pribadi / komunitas"
              maxLength={150}
              disabled={!canEdit}
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>Kredensial / profil singkat</label>
            <input
              className="jw-input"
              value={form.penyelenggara_info}
              onChange={set('penyelenggara_info')}
              placeholder="Contoh: Psikolog klinis / Komunitas"
              disabled={!canEdit}
            />
          </div>
        </div>

        <div>
          <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>Deskripsi &amp; tujuan</label>
          <textarea
            className="jw-textarea"
            rows={3}
            value={form.deskripsi}
            onChange={set('deskripsi')}
            placeholder="Jelaskan materi, sasaran peserta, dan manfaat acara."
            disabled={!canEdit}
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 10 }}>
          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 6 }}>Mulai (WIB) *</label>
            <input type="datetime-local" className="jw-input" value={form.tanggal_mulai} onChange={set('tanggal_mulai')} disabled={!canEdit} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 6 }}>Selesai (WIB) *</label>
            <input type="datetime-local" className="jw-input" value={form.tanggal_selesai} onChange={set('tanggal_selesai')} disabled={!canEdit} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 6 }}>Batas daftar (WIB)</label>
            <input type="datetime-local" className="jw-input" value={form.batas_pendaftaran} onChange={set('batas_pendaftaran')} disabled={!canEdit} />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 10 }}>
          <div>
            <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>Format *</label>
            <select className="jw-select" value={form.type} onChange={set('type')} disabled={!canEdit}>
              <option value="ONLINE">Online</option>
              <option value="OFFLINE">Tatap muka (Offline)</option>
            </select>
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>Harga tiket (Rp)</label>
            <input type="number" className="jw-input" min={0} step={1000} value={form.harga} onChange={set('harga')} disabled={!canEdit} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>Kuota peserta</label>
            <input type="number" className="jw-input" min={1} value={form.kapasitas} onChange={set('kapasitas')} placeholder="Opsional" disabled={!canEdit} />
          </div>
        </div>

        {form.type === 'OFFLINE' ? (
          <div>
            <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>Lokasi acara *</label>
            <input
              className="jw-input"
              value={form.lokasi}
              onChange={set('lokasi')}
              placeholder="Alamat lengkap gedung / aula / kota"
              disabled={!canEdit}
            />
          </div>
        ) : (
          <div>
            <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>Link meeting (opsional)</label>
            <input
              type="url"
              className="jw-input"
              value={form.link_meeting}
              onChange={set('link_meeting')}
              placeholder="https://meet.google.com/…"
              disabled={!canEdit}
            />
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 10 }}>
          <div>
            <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>Email narahubung</label>
            <input type="email" className="jw-input" value={form.kontak_email} onChange={set('kontak_email')} placeholder="panitia@example.com" disabled={!canEdit} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>No. WhatsApp / Telepon</label>
            <input className="jw-input" value={form.kontak_telepon} onChange={set('kontak_telepon')} placeholder="0812…" disabled={!canEdit} />
          </div>
        </div>

        {/* Poster Upload */}
        <div>
          <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>
            Poster event (opsional · PNG/JPG/WEBP maks 5 MB)
          </label>
          {canEdit && (
            <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
              <input
                ref={posterInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                style={{ display: 'none' }}
                onChange={handleUploadPoster}
              />
              <button
                type="button"
                className="jw-btn-secondary jw-btn-sm"
                onClick={() => posterInputRef.current?.click()}
                disabled={uploadingPoster}
              >
                <Upload size={14} />
                <span>{uploadingPoster ? 'Mengunggah…' : 'Unggah poster'}</span>
              </button>
            </div>
          )}
          <input
            type="url"
            className="jw-input"
            value={form.gambar_url}
            onChange={set('gambar_url')}
            placeholder="https://..."
            disabled={!canEdit}
          />
          {form.gambar_url && isHttpUrl(form.gambar_url) && (
            <img
              src={normalizeImageUrl(form.gambar_url)}
              alt="Preview poster"
              style={{ width: '100%', maxHeight: 160, objectFit: 'cover', borderRadius: 12, marginTop: 8, border: '1px solid var(--border-color)' }}
            />
          )}
        </div>

        {error && (
          <div className="jw-alert error">
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <AlertCircle size={16} /> {error}
            </span>
          </div>
        )}

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', paddingTop: 6 }}>
          {canCancel && (
            <button type="button" className="jw-btn-danger-outline" onClick={handleCancelProposal} disabled={busy}>
              <Ban size={15} />
              <span>Batalkan</span>
            </button>
          )}
          {canEdit && (
            <>
              <button type="button" className="jw-btn-secondary" style={{ flex: 1 }} onClick={() => handleSave(false)} disabled={busy}>
                <Save size={15} />
                <span>Simpan Draf</span>
              </button>
              <button type="button" className="jw-btn-primary" style={{ flex: 1.3 }} onClick={() => handleSave(true)} disabled={busy}>
                <Send size={15} />
                <span>{status === 'REJECTED' ? 'Ajukan Ulang' : 'Kirim untuk Review'}</span>
              </button>
            </>
          )}
        </div>
      </div>
    </BottomSheetModal>
  );
}
