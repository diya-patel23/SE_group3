import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FiArrowLeft, FiUser } from 'react-icons/fi';

const Checkout = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { slot, doctor, consultType } = location.state || {};
  const [cardForm, setCardForm] = useState({ name: '', number: '', expiry: '', cvv: '' });
  const [tab, setTab] = useState('card');
  const fee = slot?.fee || 0;
  const total = fee;

  if (!slot) return <div className="p-8 text-center"><p className="text-[var(--color-text-secondary)]">No checkout data</p><button onClick={() => navigate('/patient/dashboard')} className="mt-4 text-[var(--color-primary)]">{t('patient.backToDashboard')}</button></div>;

  return (
    <div className="max-w-md mx-auto space-y-4">
      <div className="flex items-center gap-3 mb-4">
        <button onClick={() => navigate(-1)} className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"><FiArrowLeft className="w-5 h-5" /></button>
        <h1 className="text-lg font-bold text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]">{t('patient.checkout')}</h1>
      </div>
      {/* Summary */}
      <div className="card p-4">
        <h3 className="font-semibold text-sm mb-3 text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]">{t('patient.appointmentSummary')}</h3>
        <div className="flex items-center gap-3 mb-3">
          <div className="w-10 h-10 rounded-full bg-[var(--color-primary)] flex items-center justify-center text-white"><FiUser className="w-5 h-5" /></div>
          <div><p className="font-medium text-sm text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]">{typeof doctor === 'object' ? doctor.name : 'Doctor'}</p></div>
        </div>
        <div className="text-sm space-y-1 text-[var(--color-text-secondary)]">
          <p>{new Date(slot.date).toLocaleDateString('en-IN')} · {slot.startTime}-{slot.endTime}</p>
          <p className="capitalize">{consultType}</p>
          <p className="font-bold text-[var(--color-primary)] text-lg">₹{fee}</p>
        </div>
      </div>
      {/* Payment */}
      <div className="card p-4">
        <div className="flex gap-1 mb-4 bg-[var(--color-bg)] dark:bg-[var(--color-dark-bg)] rounded-lg p-1">
          {['card', 'upi', 'wallet'].map(m => (
            <button key={m} onClick={() => setTab(m)} className={`flex-1 py-2 rounded text-xs font-medium ${tab === m ? 'bg-white dark:bg-[var(--color-dark-card)] text-[var(--color-primary)] shadow' : 'text-[var(--color-text-secondary)]'}`}>{t(`patient.${m}`)}</button>
          ))}
        </div>
        <div className="space-y-3">
          <input placeholder={t('patient.cardholderName')} value={cardForm.name} onChange={e => setCardForm({...cardForm, name: e.target.value})} className="w-full px-3 py-2.5 rounded-lg border border-[var(--color-border)] dark:border-[var(--color-dark-border)] bg-white dark:bg-[var(--color-dark-bg)] text-sm outline-none text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]" />
          <input placeholder={t('patient.cardNumber')} value={cardForm.number} onChange={e => setCardForm({...cardForm, number: e.target.value})} className="w-full px-3 py-2.5 rounded-lg border border-[var(--color-border)] dark:border-[var(--color-dark-border)] bg-white dark:bg-[var(--color-dark-bg)] text-sm outline-none text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]" />
          <div className="grid grid-cols-2 gap-2">
            <input placeholder={t('patient.expiry')} value={cardForm.expiry} onChange={e => setCardForm({...cardForm, expiry: e.target.value})} className="px-3 py-2.5 rounded-lg border border-[var(--color-border)] dark:border-[var(--color-dark-border)] bg-white dark:bg-[var(--color-dark-bg)] text-sm outline-none text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]" />
            <input placeholder={t('patient.cvv')} value={cardForm.cvv} onChange={e => setCardForm({...cardForm, cvv: e.target.value})} className="px-3 py-2.5 rounded-lg border border-[var(--color-border)] dark:border-[var(--color-dark-border)] bg-white dark:bg-[var(--color-dark-bg)] text-sm outline-none text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)]" />
          </div>
          <label className="flex items-center gap-2 text-xs text-[var(--color-text-secondary)]">
            <input type="checkbox" className="rounded" /> {t('patient.saveCardFuture')}
          </label>
        </div>
        <p className="text-sm font-semibold text-[var(--color-text-primary)] dark:text-[var(--color-dark-text-primary)] mt-4 mb-2">{t('patient.totalAmount')}: ₹{total}</p>
        <button className="w-full py-3 rounded-xl bg-[var(--color-primary)] text-white font-semibold shadow-lg">{t('patient.payAndConfirm')}</button>
        <p className="text-center text-[10px] text-[var(--color-text-secondary)] mt-2 uppercase">{t('patient.secureEncrypted')}</p>
      </div>
    </div>
  );
};

export default Checkout;
