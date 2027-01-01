import { useState } from 'react';
import { X, ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import { addTransaction } from '../services/api';
import { expenseCategories, incomeCategories } from '../constants/transactionCategories';
import { useToast } from '../context/ToastContext';
import styles from './AddTransactionModal.module.css';

const today = () => {
  const date = new Date();
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
};

const AddTransactionModal = ({ onClose, onSaved, initialType = 'expense' }) => {
  const [type, setType] = useState(initialType);
  const [form, setForm] = useState({
    amount: '',
    category: initialType === 'income' ? 'Salary' : 'Food',
    merchant: '',
    bucket: 'Variable/Discretionary',
    paymentMode: 'UPI',
    date: today(),
    note: ''
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const { showToast } = useToast();

  const setField = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
  };

  const changeType = (nextType) => {
    setType(nextType);
    setForm((current) => ({
      ...current,
      category: nextType === 'income' ? 'Salary' : 'Food',
      bucket: nextType === 'income' ? 'Income' : 'Variable/Discretionary'
    }));
  };

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setSaving(true);
    try {
      await addTransaction({
        ...form,
        amount: Number(form.amount),
        type,
        bucket: type === 'income' ? 'Income' : form.bucket
      });
      onClose();
      if (onSaved) {
        try {
          await onSaved();
        } catch (refreshError) {
          showToast(`Transaction saved, but the list could not refresh: ${refreshError.message}`, 'error');
        }
      }
    } catch (requestError) {
      setError(requestError.message || 'Could not save this transaction.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={styles.overlay} onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby="transaction-title">
        <header className={styles.header}>
          <div>
            <span className={styles.kicker}>Money in / money out</span>
            <h2 id="transaction-title">Add transaction</h2>
          </div>
          <button type="button" className={styles.close} onClick={onClose} aria-label="Close dialog"><X size={20} /></button>
        </header>

        <div className={styles.switcher} role="group" aria-label="Transaction type">
          <button type="button" className={type === 'expense' ? styles.expenseActive : ''} onClick={() => changeType('expense')}>
            <ArrowUpRight size={17} /> Expense
          </button>
          <button type="button" className={type === 'income' ? styles.incomeActive : ''} onClick={() => changeType('income')}>
            <ArrowDownLeft size={17} /> Income / received
          </button>
        </div>

        <form onSubmit={submit} className={styles.form}>
          <label className={styles.amountField}>
            <span>Amount</span>
            <div><span>₹</span><input type="number" min="0.01" step="0.01" required value={form.amount} onChange={setField('amount')} placeholder="0.00" autoFocus /></div>
          </label>

          <div className={styles.grid}>
            <label>
              <span>Category</span>
              <select value={form.category} onChange={setField('category')} required>
                {(type === 'income' ? incomeCategories : expenseCategories).map((category) => <option key={category}>{category}</option>)}
              </select>
            </label>
            <label><span>{type === 'income' ? 'From / item (optional)' : 'Place or item (optional)'}</span><input value={form.merchant} onChange={setField('merchant')} placeholder={type === 'income' ? 'e.g. salary, freelance' : 'e.g. Burger King, burger'} /></label>
          </div>

          {type === 'expense' && (
            <div className={styles.grid}>
              <label>
                <span>Budget bucket</span>
                <select value={form.bucket} onChange={setField('bucket')}>
                  <option>Fixed/Must-Pay</option>
                  <option>Variable/Discretionary</option>
                  <option>Savings/Wealth</option>
                </select>
              </label>
              <label>
                <span>Payment method</span>
                <select value={form.paymentMode} onChange={setField('paymentMode')}>
                  <option>UPI</option><option>Cash</option><option>Card</option>
                </select>
              </label>
            </div>
          )}

          <div className={styles.grid}>
            <label><span>Date</span><input type="date" value={form.date} onChange={setField('date')} required /></label>
            {type === 'income' && <label><span>Received via</span><select value={form.paymentMode} onChange={setField('paymentMode')}><option>UPI</option><option>Cash</option><option>Card</option></select></label>}
          </div>

          <label><span>Note <small>(optional)</small></span><textarea rows="2" value={form.note} onChange={setField('note')} placeholder="Add a note" /></label>
          {error && <p className={styles.error} role="alert">{error}</p>}
          <button className={styles.submit} disabled={saving}>{saving ? 'Saving…' : `Save ${type === 'income' ? 'income' : 'expense'}`}</button>
        </form>
      </section>
    </div>
  );
};

export default AddTransactionModal;
