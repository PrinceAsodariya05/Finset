import { useCallback, useEffect, useState } from 'react';
import { Plus, Search, Pencil, Trash2, Check, X } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { deleteTransaction, fetchTransactions, restoreTransaction, updateTransaction } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useSelectedMonth } from '../../hooks/useSelectedMonth';
import { expenseCategories, incomeCategories } from '../../constants/transactionCategories';
import AddTransactionModal from '../../components/AddTransactionModal';
import styles from './Transactions.module.css';

const money = (amount) => `₹${Number(amount || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const categories = [...new Set([...expenseCategories, ...incomeCategories])];
const initialEdit = (transaction) => ({
  amount: transaction.amount,
  merchant: transaction.merchant,
  category: transaction.category,
  bucket: transaction.bucket
});

const Transactions = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [transactions, setTransactions] = useState([]);
  const [filters, setFilters] = useState({
    q: searchParams.get('q') || '',
    type: 'all',
    category: 'all',
    bucket: 'all'
  });
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState('');
  const [editForm, setEditForm] = useState({});
  const [modalOpen, setModalOpen] = useState(false);
  const { showToast } = useToast();
  const month = useSelectedMonth();

  const loadTransactions = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetchTransactions({ ...filters, month });
      setTransactions(response.data || []);
    } catch (error) {
      showToast(error.message || 'Could not load transactions.', 'error');
    } finally {
      setLoading(false);
    }
  }, [filters, month, showToast]);

  useEffect(() => {
    const timer = setTimeout(loadTransactions, 180);
    return () => clearTimeout(timer);
  }, [loadTransactions]);

  useEffect(() => {
    if (filters.q) setSearchParams({ q: filters.q }, { replace: true });
    else setSearchParams({}, { replace: true });
  }, [filters.q, setSearchParams]);

  const updateFilter = (field) => (event) => setFilters(current => ({ ...current, [field]: event.target.value }));
  const startEdit = (transaction) => {
    setEditing(transaction._id);
    setEditForm(initialEdit(transaction));
  };
  const changeEdit = (field) => (event) => setEditForm(current => ({ ...current, [field]: event.target.value }));

  const saveEdit = async (id) => {
    try {
      await updateTransaction(id, { ...editForm, amount: Number(editForm.amount) });
      setEditing('');
      await loadTransactions();
      showToast('Transaction updated.', 'success');
    } catch (error) {
      showToast(error.message || 'Could not update transaction.', 'error');
    }
  };

  const deleteRow = async (transaction) => {
    try {
      await deleteTransaction(transaction._id);
      setTransactions(current => current.filter(item => item._id !== transaction._id));
      showToast('Transaction deleted.', 'info', 6000, {
        label: 'Undo',
        onClick: async () => {
          try {
            await restoreTransaction(transaction._id);
            await loadTransactions();
            showToast('Transaction restored.', 'success');
          } catch (error) {
            showToast(error.message || 'Could not restore transaction.', 'error');
          }
        }
      });
    } catch (error) {
      showToast(error.message || 'Could not delete transaction.', 'error');
    }
  };

  return (
    <main className={styles.page}>
      <header className={styles.heading}>
        <div><span className={styles.kicker}>Your money, all in one place</span><h1>Transactions</h1><p>Search, review and edit your money in and out.</p></div>
        <button className={styles.addButton} onClick={() => setModalOpen(true)}><Plus size={18} /> Add transaction</button>
      </header>

      <section className={styles.filters} aria-label="Transaction filters">
        <label className={styles.search}><Search size={17} /><input value={filters.q} onChange={updateFilter('q')} placeholder="Search merchant, note or category" aria-label="Search transactions" /></label>
        <select value={filters.type} onChange={updateFilter('type')} aria-label="Transaction type"><option value="all">All activity</option><option value="income">Money in</option><option value="expense">Money out</option></select>
        <select value={filters.category} onChange={updateFilter('category')} aria-label="Category"><option value="all">All categories</option>{categories.map((category) => <option key={category}>{category}</option>)}</select>
        <select value={filters.bucket} onChange={updateFilter('bucket')} aria-label="Bucket"><option value="all">All buckets</option><option>Fixed/Must-Pay</option><option>Variable/Discretionary</option><option>Savings/Wealth</option><option>Income</option></select>
      </section>

      <section className={styles.tableCard}>
        {loading ? <div className={styles.skeleton} /> : transactions.length ? (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead><tr><th>Date</th><th>Transaction</th><th>Category / bucket</th><th>Payment</th><th className={styles.amountHead}>Amount</th><th>Actions</th></tr></thead>
              <tbody>
                {transactions.map(transaction => (
                  <tr key={transaction._id}>
                    <td>{new Date(transaction.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
                    <td>
                      {editing === transaction._id
                        ? <input className={styles.inlineInput} value={editForm.merchant} onChange={changeEdit('merchant')} aria-label="Merchant" />
                        : <div className={styles.merchant}><strong>{transaction.merchant}</strong><span>{transaction.type === 'income' ? 'Received' : 'Spent'}</span></div>}
                    </td>
                    <td>{editing === transaction._id ? (
                      <div className={styles.inlineStack}>
                        <select className={styles.inlineInput} value={editForm.category} onChange={changeEdit('category')} aria-label="Category">
                          {!categories.includes(editForm.category) && <option>{editForm.category}</option>}
                          {categories.map((category) => <option key={category}>{category}</option>)}
                        </select>
                        <select className={styles.inlineInput} value={editForm.bucket} onChange={changeEdit('bucket')} aria-label="Budget bucket">
                          <option>Fixed/Must-Pay</option><option>Variable/Discretionary</option><option>Savings/Wealth</option><option>Income</option>
                        </select>
                      </div>
                    ) : <div className={styles.category}><strong>{transaction.category}</strong><span>{transaction.bucket}</span></div>}</td>
                    <td>{transaction.paymentMode || '—'}</td>
                    <td className={`${styles.amount} ${transaction.type === 'income' ? styles.income : styles.expense}`}>
                      {editing === transaction._id ? <input type="number" min="0.01" step="0.01" className={styles.inlineInput} value={editForm.amount} onChange={changeEdit('amount')} aria-label="Amount" /> : <>{transaction.type === 'income' ? '+' : '−'}{money(transaction.amount)}</>}
                    </td>
                    <td><div className={styles.rowActions}>
                      {editing === transaction._id ? <>
                        <button className={styles.saveIcon} onClick={() => saveEdit(transaction._id)} aria-label="Save transaction"><Check size={16} /></button>
                        <button onClick={() => setEditing('')} aria-label="Cancel edit"><X size={16} /></button>
                      </> : <>
                        <button onClick={() => startEdit(transaction)} aria-label={`Edit ${transaction.merchant}`}><Pencil size={15} /></button>
                        <button className={styles.deleteIcon} onClick={() => deleteRow(transaction)} aria-label={`Delete ${transaction.merchant}`}><Trash2 size={15} /></button>
                      </>}
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <div className={styles.empty}><span className={styles.emptyIcon}><Search size={20} /></span><strong>No transactions found</strong><p>When you add an expense or receive money, it will show up here.</p><button onClick={() => setModalOpen(true)}><Plus size={16} /> Add your first transaction</button></div>}
      </section>

      {modalOpen && <AddTransactionModal onClose={() => setModalOpen(false)} onSaved={loadTransactions} />}
    </main>
  );
};

export default Transactions;
