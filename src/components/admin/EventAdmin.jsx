import { useEffect, useMemo, useState } from 'react';
import {
  CalendarPlus,
  AlertCircle,
  CalendarX,
  FileEdit,
  Send,
  CheckCircle2,
  Ban,
  Inbox,
  ShieldCheck,
  ShieldX,
  ExternalLink,
  ArrowRight,
} from 'lucide-react';
import EventCard from '../events/EventCard';
import EventFormModal from './EventFormModal';
import ManageEventModal from './ManageEventModal';
import BottomSheetModal from '../common/BottomSheetModal';
import {
  adminListEventProposals,
  adminListEvents,
  adminReviewEventProposal,
} from '../../service/adminService';
import {
  PROPOSAL_STATUS,
  formatEventDay,
  formatEventTime,
  formatPrice,
} from '../../service/eventService';
import { safeExternalUrl } from '../../service/psychologistService';
import { useToast } from '../../context/ToastContext';
import '../../styles/events.css';

const EVENT_TABS = [
  { id: 'DRAFT', label: 'Draf', icon: FileEdit },
  { id: 'PUBLISHED', label: 'Dipublikasikan', icon: Send },
  { id: 'COMPLETED', label: 'Selesai', icon: CheckCircle2 },
  { id: 'CANCELLED', label: 'Dibatalkan', icon: Ban },
];

const PROPOSAL_TABS = [
  { id: 'SUBMITTED', label: 'Menunggu Review' },
  { id: 'APPROVED', label: 'Disetujui' },
  { id: 'REJECTED', label: 'Ditolak' },
  { id: 'DRAFT', label: 'Draf User' },
  { id: 'CANCELLED', label: 'Dibatalkan' },
];

function RejectProposalModal({ proposal, busy, onClose, onConfirm }) {
  const [reason, setReason] = useState(proposal.catatan_admin || '');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!reason.trim()) {
      setError('Alasan penolakan wajib diisi agar pengaju tahu apa yang perlu diperbaiki.');
      return;
    }
    onConfirm(reason.trim());
  };

  return (
    <BottomSheetModal
      isOpen
      onClose={onClose}
      title="Tolak Proposal Event"
      subtitle={proposal.judul}
      maxWidth={480}
    >
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div>
          <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>
            Alasan penolakan (wajib)
          </label>
          <textarea
            className="jw-textarea"
            rows={4}
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              setError('');
            }}
            placeholder="Contoh: Jadwal terlalu dekat atau deskripsi acara perlu dilengkapi."
            maxLength={1000}
            autoFocus
          />
        </div>

        {error && (
          <div className="jw-alert error">
            <span>{error}</span>
          </div>
        )}

        <div style={{ display: 'flex', gap: 10 }}>
          <button type="button" className="jw-btn-secondary" style={{ flex: 1 }} onClick={onClose} disabled={busy}>
            Batal
          </button>
          <button type="submit" className="jw-btn-crisis" style={{ flex: 1, minHeight: 46 }} disabled={busy || !reason.trim()}>
            <ShieldX size={16} />
            <span>{busy ? 'Menyimpan…' : 'Tolak Proposal'}</span>
          </button>
        </div>
      </form>
    </BottomSheetModal>
  );
}

/** Admin: kelola proposal event masuk serta buat/publikasikan event. */
export default function EventAdmin({ onError }) {
  const { showToast } = useToast();
  const [mode, setMode] = useState('events'); // 'events' | 'proposals'
  const [events, setEvents] = useState([]);
  const [proposals, setProposals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('PUBLISHED');
  const [proposalTab, setProposalTab] = useState('SUBMITTED');
  const [manageEvent, setManageEvent] = useState(null);
  const [formEvent, setFormEvent] = useState(undefined); // undefined = tertutup, null = buat baru
  const [rejectTarget, setRejectTarget] = useState(null);
  const [busyProposalId, setBusyProposalId] = useState(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    let cancelled = false;
    Promise.all([adminListEvents(), adminListEventProposals({ limit: 100 })])
      .then(([evts, props]) => {
        if (cancelled) return;
        setEvents(evts);
        setProposals(props);
        setNow(Date.now());
      })
      .catch((err) => !cancelled && !onError(err) && setError(err.message))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [onError]);

  const counts = useMemo(() => {
    const c = { DRAFT: 0, PUBLISHED: 0, COMPLETED: 0, CANCELLED: 0 };
    events.forEach((e) => {
      c[e.status] = (c[e.status] || 0) + 1;
    });
    return c;
  }, [events]);

  const proposalCounts = useMemo(() => {
    const c = { SUBMITTED: 0, APPROVED: 0, REJECTED: 0, DRAFT: 0, CANCELLED: 0 };
    proposals.forEach((p) => {
      c[p.status] = (c[p.status] || 0) + 1;
    });
    return c;
  }, [proposals]);

  const visibleEvents = events.filter((e) => e.status === tab);
  const visibleProposals = proposals.filter((p) => p.status === proposalTab);

  const applyUpdate = (updated) => {
    setEvents((prev) =>
      prev.some((e) => e.id_event === updated.id_event)
        ? prev.map((e) => (e.id_event === updated.id_event ? updated : e))
        : [updated, ...prev]
    );
    setManageEvent((m) => (m?.id_event === updated.id_event ? updated : m));
  };

  const applyProposalUpdate = (updated) => {
    setProposals((prev) =>
      prev.map((p) => (p.id_proposal === updated.id_proposal ? updated : p))
    );
  };

  const handleOpenCreatedEvent = async (eventId) => {
    if (!eventId) return;
    let found = events.find((e) => String(e.id_event) === String(eventId));
    if (!found) {
      try {
        const fresh = await adminListEvents();
        setEvents(fresh);
        found = fresh.find((e) => String(e.id_event) === String(eventId));
      } catch (err) {
        if (!onError(err)) setError(err.message);
        return;
      }
    }
    if (found) {
      setMode('events');
      setTab(found.status || 'DRAFT');
      setManageEvent(found);
    }
  };

  const handleApproveProposal = async (proposal) => {
    setBusyProposalId(proposal.id_proposal);
    setError('');
    try {
      const updated = await adminReviewEventProposal(proposal.id_proposal, { status: 'APPROVED' });
      applyProposalUpdate(updated);
      const freshEvents = await adminListEvents();
      setEvents(freshEvents);
      showToast('Proposal disetujui! Event draf siap dipublikasikan.');
    } catch (err) {
      if (!onError(err)) setError(err.message);
    } finally {
      setBusyProposalId(null);
    }
  };

  const handleRejectProposal = async (catatan) => {
    const proposal = rejectTarget;
    if (!proposal) return;
    setBusyProposalId(proposal.id_proposal);
    setError('');
    try {
      const updated = await adminReviewEventProposal(proposal.id_proposal, {
        status: 'REJECTED',
        catatan,
      });
      applyProposalUpdate(updated);
      setRejectTarget(null);
      showToast('Proposal event ditolak.');
    } catch (err) {
      if (!onError(err)) setError(err.message);
    } finally {
      setBusyProposalId(null);
    }
  };

  return (
    <div className="av-section">
      {/* Mode Switcher: Kelola Event vs Proposal Event */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <div className="jw-tabs" style={{ maxWidth: 420 }}>
          <button
            type="button"
            className={`jw-tab-btn ${mode === 'events' ? 'active' : ''}`}
            onClick={() => setMode('events')}
          >
            Kelola Event ({events.length})
          </button>
          <button
            type="button"
            className={`jw-tab-btn ${mode === 'proposals' ? 'active' : ''}`}
            onClick={() => setMode('proposals')}
          >
            Proposal Event ({proposalCounts.SUBMITTED} baru)
          </button>
        </div>

        <button type="button" className="pp-btn-secondary" onClick={() => setFormEvent(null)}>
          <CalendarPlus size={16} /> Buat Event
        </button>
      </div>

      {error && (
        <div className="auth-error-alert">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {mode === 'events' ? (
        <>
          <div className="av-toolbar">
            <div className="av-tabs" role="tablist">
              {EVENT_TABS.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={tab === id}
                  className={`av-tab ${tab === id ? 'active' : ''}`}
                  onClick={() => setTab(id)}
                >
                  <Icon size={15} />
                  <span>{label}</span>
                  <span className="av-tab-count">{counts[id] || 0}</span>
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="psikolog-empty-state">Memuat event…</div>
          ) : visibleEvents.length === 0 ? (
            <div className="psikolog-empty-state">
              <CalendarX size={28} />
              <strong>Belum ada event di sini</strong>
            </div>
          ) : (
            <div className="events-cards-grid">
              {visibleEvents.map((evt) => (
                <EventCard key={evt.id_event} event={evt} adminMode onOpen={setManageEvent} />
              ))}
            </div>
          )}
        </>
      ) : (
        <>
          <div className="av-toolbar">
            <div className="av-tabs" role="tablist">
              {PROPOSAL_TABS.map(({ id, label }) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={proposalTab === id}
                  className={`av-tab ${proposalTab === id ? 'active' : ''}`}
                  onClick={() => setProposalTab(id)}
                >
                  <span>{label}</span>
                  <span className="av-tab-count">{proposalCounts[id] || 0}</span>
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="psikolog-empty-state">Memuat proposal event…</div>
          ) : visibleProposals.length === 0 ? (
            <div className="psikolog-empty-state">
              <Inbox size={28} />
              <strong>Tidak ada proposal dengan status ini</strong>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {visibleProposals.map((p) => {
                const meta = PROPOSAL_STATUS[p.status] || PROPOSAL_STATUS.SUBMITTED;
                const posterUrl = safeExternalUrl(p.gambar_url);
                const busy = busyProposalId === p.id_proposal;

                return (
                  <article key={p.id_proposal} className="jw-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
                          <span className={`jw-badge ${meta.cls}`}>{meta.label}</span>
                          <span className="jw-badge cream">{p.type === 'ONLINE' ? 'Online' : 'Tatap muka'}</span>
                          <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--primary)' }}>
                            {formatPrice(p.harga)}
                          </span>
                        </div>
                        <h3 className="jw-display" style={{ fontSize: 18 }}>{p.judul}</h3>
                        <p style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 2 }}>
                          Penyelenggara: <strong>{p.penyelenggara}</strong>
                          {p.penyelenggara_info && <> · {p.penyelenggara_info}</>}
                        </p>
                        <p style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 2 }}>
                          {formatEventDay(p.tanggal_mulai)} · {formatEventTime(p.tanggal_mulai, p.tanggal_selesai)}
                          {p.kapasitas && <> · Kuota {p.kapasitas}</>}
                          {p.lokasi && <> · {p.lokasi}</>}
                        </p>
                      </div>

                      {posterUrl && (
                        <a href={posterUrl} target="_blank" rel="noopener noreferrer" className="jw-btn-secondary jw-btn-sm">
                          <ExternalLink size={14} />
                          <span>Lihat Poster</span>
                        </a>
                      )}
                    </div>

                    {p.deskripsi && (
                      <p style={{ fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.5 }}>{p.deskripsi}</p>
                    )}

                    {(p.kontak_email || p.kontak_telepon) && (
                      <div style={{ fontSize: 12, color: 'var(--text-light)' }}>
                        Narahubung: {[p.kontak_email, p.kontak_telepon].filter(Boolean).join(' · ')}
                      </div>
                    )}

                    {p.status === 'REJECTED' && p.catatan_admin && (
                      <div className="jw-alert error" style={{ fontSize: 12.5 }}>
                        <span>Alasan penolakan: {p.catatan_admin}</span>
                      </div>
                    )}

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', paddingTop: 10, borderTop: '1px solid var(--border-color)' }}>
                      {p.status === 'APPROVED' && p.id_event ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                          <span style={{ fontSize: 12.5, color: 'var(--green)', fontWeight: 600 }}>
                            Event draf sudah dibuat. Publikasikan agar muncul ke user.
                          </span>
                          <button
                            type="button"
                            className="jw-btn-primary jw-btn-sm"
                            onClick={() => handleOpenCreatedEvent(p.id_event)}
                          >
                            <span>Buka / Publish Event</span>
                            <ArrowRight size={14} />
                          </button>
                        </div>
                      ) : (
                        <span style={{ fontSize: 11.5, color: 'var(--text-light)' }}>
                          ID: {String(p.id_proposal).slice(0, 8)}
                        </span>
                      )}

                      {p.status === 'SUBMITTED' && (
                        <div style={{ display: 'flex', gap: 8 }}>
                          <button
                            type="button"
                            className="jw-btn-danger-outline jw-btn-sm"
                            onClick={() => setRejectTarget(p)}
                            disabled={busy}
                          >
                            <ShieldX size={14} />
                            <span>Tolak</span>
                          </button>
                          <button
                            type="button"
                            className="jw-btn-primary jw-btn-sm"
                            onClick={() => handleApproveProposal(p)}
                            disabled={busy}
                          >
                            <ShieldCheck size={14} />
                            <span>{busy ? 'Memproses…' : 'Setujui'}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {manageEvent && (
        <ManageEventModal
          event={manageEvent}
          now={now}
          onError={onError}
          onClose={() => setManageEvent(null)}
          onChange={applyUpdate}
          onEdit={() => {
            setFormEvent(manageEvent);
            setManageEvent(null);
          }}
        />
      )}

      {formEvent !== undefined && (
        <EventFormModal
          event={formEvent}
          onError={onError}
          onClose={() => setFormEvent(undefined)}
          onSaved={(saved) => {
            applyUpdate(saved);
            setMode('events');
            setTab(saved.status);
            setFormEvent(undefined);
          }}
        />
      )}

      {rejectTarget && (
        <RejectProposalModal
          proposal={rejectTarget}
          busy={busyProposalId === rejectTarget.id_proposal}
          onClose={() => setRejectTarget(null)}
          onConfirm={handleRejectProposal}
        />
      )}
    </div>
  );
}
