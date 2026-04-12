import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import api from '../../services/api';
import { FiImage, FiPaperclip, FiLink, FiTrash2, FiSearch } from 'react-icons/fi';

const Announcements = () => {
  const { t } = useTranslation();
  const [announcements, setAnnouncements] = useState([]);
  const [message, setMessage] = useState('');
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [showCount, setShowCount] = useState(2);

  useEffect(() => { fetchAnnouncements(); }, []);

  const fetchAnnouncements = async () => {
    try {
      const { data } = await api.get('/doctor/announcements');
      setAnnouncements(data.announcements || []);
    } catch (err) { console.error(err); }
  };

  const broadcast = async () => {
    if (!message.trim()) return;
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('message', message);
      files.forEach(f => formData.append('mediaFiles', f));
      await api.post('/doctor/announcements', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      setMessage('');
      setFiles([]);
      fetchAnnouncements();
    } catch (err) { console.error(err); }
    setLoading(false);
  };

  const deleteAnnouncement = async (id) => {
    try {
      await api.delete(`/doctor/announcements/${id}`);
      fetchAnnouncements();
    } catch (err) { console.error(err); }
  };

  const filtered = announcements.filter(a => !search || a.message.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-6">
      {/* CREATE ANNOUNCEMENT */}
      <section className="card p-6">
        <h2 className="text-lg font-bold text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] mb-4">
          {t('doctor.broadcastAnnouncement')}
        </h2>
        <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={4}
          placeholder={t('doctor.createAnnouncement')}
          className="w-full px-4 py-3 rounded-xl border border-[var(--color-border)] dark:border-[var(--color-dark-border)] bg-white dark:bg-[var(--color-dark-bg)] text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] placeholder-[var(--color-text-secondary)] outline-none focus:border-[var(--color-primary)] resize-none" />
        <div className="flex items-center justify-between mt-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-[var(--color-text-secondary)]">{t('doctor.addMedia')}:</span>
            <label className="p-2 rounded-lg hover:bg-[var(--color-primary-light)] dark:hover:bg-[var(--color-dark-primary-light)] cursor-pointer transition-colors">
              <FiImage className="w-4 h-4 text-[var(--color-text-secondary)]" />
              <input type="file" accept="image/*" onChange={(e) => setFiles([...files, ...e.target.files])} className="hidden" multiple />
            </label>
            <label className="p-2 rounded-lg hover:bg-[var(--color-primary-light)] dark:hover:bg-[var(--color-dark-primary-light)] cursor-pointer transition-colors">
              <FiPaperclip className="w-4 h-4 text-[var(--color-text-secondary)]" />
              <input type="file" onChange={(e) => setFiles([...files, ...e.target.files])} className="hidden" multiple />
            </label>
            <button className="p-2 rounded-lg hover:bg-[var(--color-primary-light)] dark:hover:bg-[var(--color-dark-primary-light)] transition-colors">
              <FiLink className="w-4 h-4 text-[var(--color-text-secondary)]" />
            </button>
          </div>
          <button onClick={broadcast} disabled={loading || !message.trim()}
            className="px-6 py-2.5 rounded-xl bg-[var(--color-primary)] text-white text-sm font-semibold hover:bg-[var(--color-primary-dark)] transition-all disabled:opacity-50 shadow-md">
            {loading ? t('common.loading') : t('doctor.broadcastAnnouncement')}
          </button>
        </div>
        {files.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-2">
            {[...files].map((f, i) => (
              <span key={i} className="text-xs px-2 py-1 rounded-lg bg-[var(--color-primary-light)] text-[var(--color-primary)]">{f.name}</span>
            ))}
          </div>
        )}
      </section>

      {/* PREVIOUS ANNOUNCEMENTS */}
      <section className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]">{t('doctor.previousAnnouncements')}</h2>
          <div className="flex items-center gap-3">
            <div className="flex items-center bg-[var(--color-bg)] dark:bg-[var(--color-dark-bg)] rounded-lg px-3 py-1.5 border border-[var(--color-border)] dark:border-[var(--color-dark-border)]">
              <FiSearch className="w-3 h-3 text-[var(--color-text-secondary)] mr-2" />
              <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t('common.search')}
                className="bg-transparent text-xs outline-none w-32 text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]" />
            </div>
            <span className="text-xs text-[var(--color-text-secondary)]">{t('doctor.newestFirst')}</span>
          </div>
        </div>
        <div className="space-y-4">
          {filtered.length === 0 ? (
            <p className="text-center py-8 text-[var(--color-text-secondary)]">{t('common.noData')}</p>
          ) : filtered.slice(0, showCount).map((ann) => (
            <div key={ann._id} className="p-4 rounded-xl bg-[var(--color-bg)] dark:bg-[var(--color-dark-bg)] border border-[var(--color-border)] dark:border-[var(--color-dark-border)]">
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-[var(--color-primary)] flex items-center justify-center text-white text-xs font-bold">D</div>
                  <div>
                    <p className="text-sm font-medium text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]">Doctor</p>
                    <p className="text-[10px] text-[var(--color-text-secondary)]">{new Date(ann.createdAt).toLocaleString('en-IN')}</p>
                  </div>
                </div>
                <button onClick={() => deleteAnnouncement(ann._id)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors">
                  <FiTrash2 className="w-3.5 h-3.5" /> Delete
                </button>
              </div>
              <p className="text-sm text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] whitespace-pre-wrap">{ann.message}</p>
              {ann.mediaFiles?.map((url, i) => (
                <div key={i} className="mt-2">
                  {url.match(/\.(jpg|jpeg|png|webp)$/i) ? (
                    <img src={url} alt="" className="rounded-lg max-h-48 object-cover" />
                  ) : (
                    <a href={url} target="_blank" rel="noreferrer" className="text-[var(--color-primary)] text-sm hover:underline flex items-center gap-1">
                      <FiPaperclip className="w-3 h-3" /> Download attachment
                    </a>
                  )}
                </div>
              ))}
            </div>
          ))}
        </div>
        {filtered.length > showCount && (
          <button onClick={() => setShowCount(s => s + 5)} className="w-full mt-4 text-sm text-[var(--color-primary)] hover:underline font-medium">
            {t('doctor.loadMore')}
          </button>
        )}
      </section>
    </div>
  );
};

export default Announcements;
