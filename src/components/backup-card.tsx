'use client';
import { useEffect, useState } from 'react';
import { errorText, supabase } from '@/lib/supabase';
import { backupZip, readBackup, type Backup } from '@/lib/backup';
import { dmy, today } from '@/lib/format';
import { t } from '@/lib/lang';
import { useShop } from './shop';
import { Modal } from './ui';

export function BackupCard() {
  const { settings, reload, toast } = useShop();
  const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const [empty, setEmpty] = useState(false); const [file, setFile] = useState<Backup | null>(null);
  useEffect(() => { supabase.from('customers').select('id').limit(1).then(({ data }) => setEmpty(data?.length === 0)); }, []);
  async function download() {
    setBusy(true); setErr('');
    try {
      const { data, error } = await supabase.rpc('owner_backup');
      if (error) throw error;
      const zip = backupZip(data as Backup);
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([zip as BlobPart], { type: 'application/zip' }));
      a.download = `${settings.name.replace(/[^\w -]/g, '').trim() || 'Shop'} backup ${today()}.zip`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
      toast('Backup downloaded'); await reload();
    } catch (x) { setErr(errorText(x)); } finally { setBusy(false); }
  }
  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]; e.target.value = ''; setErr('');
    if (!f) return;
    try { setFile(readBackup(new Uint8Array(await f.arrayBuffer()))); } catch (x) { setErr(errorText(x)); }
  }
  async function restore() {
    setBusy(true); setErr('');
    const { error } = await supabase.rpc('restore_backup', { p: file });
    if (error) { setBusy(false); setFile(null); setErr(errorText(error)); return; }
    location.assign('/');   // start fresh with the restored settings
  }
  return (
    <section className="card" id="backup"><h2>{t('Backup')}</h2>
      <p>{t('Downloads all customers, measurements, bills and payments in one file. Keep it on a pen drive or Google Drive.')}</p>
      <p className="muted">{settings.last_backup_at ? t('Last backup: {d}', { d: dmy(settings.last_backup_at) }) : t('No backup has been taken yet.')}</p>
      <div className="actions"><button type="button" className="btn main" disabled={busy} onClick={download}>{t(busy ? 'Preparing…' : 'Take a backup')}</button></div>
      {empty && <div className="part"><h3>{t('Restore a backup')}</h3><p className="muted">{t('This shop is empty. Choose a backup file to bring all records back.')}</p>
        <div className="actions" style={{ marginTop: 10 }}><label className="btn filebtn">{t('Choose backup file')}<input type="file" accept=".zip,.json" onChange={pick} /></label></div></div>}
      {err && <p className="err" role="alert">{t(err)}</p>}
      {file && <Modal title="Restore this backup?" onClose={() => { if (!busy) setFile(null); }}><p>{t('Taken on {d}: {c} customers, {m} measurements, {o} bills.', { d: dmy(file.taken_at), c: file.customers.length, m: file.measurements.length, o: file.orders.length })}</p>
        <div className="actions"><button className="btn main" disabled={busy} onClick={restore}>{t(busy ? 'Restoring…' : 'Restore')}</button><button className="btn" disabled={busy} onClick={() => setFile(null)}>{t('Back')}</button></div></Modal>}
    </section>
  );
}
