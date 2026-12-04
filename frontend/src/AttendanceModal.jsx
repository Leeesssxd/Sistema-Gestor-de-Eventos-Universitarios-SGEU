import React, { useEffect, useState } from 'react';
import { DownloadSimple } from '@phosphor-icons/react';
import { api } from './services/portal-api';
import { downloadAttendance } from './services/attendance-export';

const loadPortalParticipants = (eventId) => api(`/events/${eventId}/participants`);
const savePortalAttendance = (id, attended) =>
  api(`/registrations/${id}/attendance`, { method: 'POST', body: { attended } });

export default function AttendanceModal({
  event,
  Modal,
  onClose,
  loadParticipants = loadPortalParticipants,
  saveAttendance = savePortalAttendance,
}) {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const readonly = !event.requiresAttendance || ['BORRADOR', 'CANCELADA'].includes(event.status);

  useEffect(() => {
    let active = true;
    loadParticipants(event.id)
      .then((participants) => {
        if (active) setRows(participants.filter((row) => row.status === 'ACTIVA'));
      })
      .catch((err) => {
        if (active) setError(err.message);
      });
    return () => {
      active = false;
    };
  }, [attempt, event.id, loadParticipants]);

  const updateAttendance = async (id, attended) => {
    setSaving(true);
    setError('');
    try {
      const saved = await saveAttendance(id, attended);
      setRows((current) => current.map((row) => (row.id === id ? { ...row, ...saved } : row)));
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const exportList = async () => {
    setError('');
    setExporting(true);
    try {
      await downloadAttendance(event.id, rows);
    } catch {
      setError('No se pudo generar el archivo de Excel. Intenta de nuevo.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <Modal open onClose={onClose} title="Lista de participantes" className="participants-modal">
      <div className="eyebrow">CONTROL DE ASISTENCIA</div>
      <h2>{event.title}</h2>
      {error && (
        <p className="notice warning" role="alert">
          {error}
        </p>
      )}
      {rows === null ? (
        error ? (
          <button
            className="button secondary"
            onClick={() => {
              setError('');
              setAttempt((current) => current + 1);
            }}
          >
            Volver a cargar
          </button>
        ) : (
          <p className="muted" role="status">
            Cargando participantes…
          </p>
        )
      ) : (
        <>
          <p className="muted">
            {rows.length} personas inscritas.{' '}
            {readonly ? 'Lista de consulta.' : 'Marca su llegada al evento.'}
          </p>
          <button className="button secondary" disabled={saving || exporting} onClick={exportList}>
            <DownloadSimple size={18} />
            {exporting ? 'Generando Excel…' : 'Descargar Excel (.xlsx)'}
          </button>
          <div className="attendees" aria-busy={saving}>
            {rows.map((row) => (
              <div className="attendee" key={row.id}>
                <div className="avatar">{row.name?.[0] || 'P'}</div>
                <div>
                  <strong>{row.name}</strong>
                  <span>{[row.control, row.folio].filter(Boolean).join(' · ')}</span>
                </div>
                <label className="attendance-check">
                  <input
                    type="checkbox"
                    checked={!!row.attended}
                    aria-label={`Presente: ${row.name}`}
                    disabled={saving || readonly}
                    onChange={(e) => updateAttendance(row.id, e.target.checked)}
                  />
                  Presente
                </label>
              </div>
            ))}
            {!rows.length && <p className="muted">Aún no hay personas inscritas.</p>}
          </div>
        </>
      )}
    </Modal>
  );
}
