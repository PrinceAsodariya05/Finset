import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CircleDollarSign, PiggyBank, Plus, ReceiptText, Trash2 } from 'lucide-react';
import AddTransactionModal from '../../components/AddTransactionModal';
import { useToast } from '../../context/ToastContext';
import { useSelectedMonth } from '../../hooks/useSelectedMonth';
import { deleteTransaction, fetchSafeToSpend, fetchTransactions, restoreTransaction } from '../../services/api';
import styles from './Overview.module.css';

const money = (value) => `₹${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

const Overview = () => {
  const [transactions, setTransactions] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [activeCard, setActiveCard] = useState(0);
  const [loadError, setLoadError] = useState('');
  const cardsRef = useRef(null);
  const month = useSelectedMonth();
  const { showToast } = useToast();
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('finset-user') || '{}'); } catch { return {}; }
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [summaryResponse, transactionResponse] = await Promise.all([
        fetchSafeToSpend(month),
        fetchTransactions({ month, limit: 6 })
      ]);
      setSummary(summaryResponse.data);
      setTransactions(transactionResponse.data || []);
      if (summaryResponse.user) {
        setUser((current) => ({ ...current, ...summaryResponse.user }));
      }
    } catch (error) {
      setLoadError(error.message || 'Could not load your overview.');
      showToast(error.message || 'Could not load your overview.', 'error');
    } finally {
      setLoading(false);
    }
  }, [month, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onCardScroll = () => {
    const strip = cardsRef.current;
    if (!strip) return;
    const card = strip.querySelector(`.${styles.summaryBlock}`);
    if (!card) return;
    setActiveCard(Math.round(strip.scrollLeft / (card.offsetWidth + 12)));
  };

  const removeTransaction = async (transaction) => {
    try {
      await deleteTransaction(transaction._id);
      setTransactions((current) => current.filter((item) => item._id !== transaction._id));
      await loadData();
      showToast('Transaction deleted.', 'info', 6000, {
        label: 'Undo',
        onClick: async () => {
          try {
            await restoreTransaction(transaction._id);
            await loadData();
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

  const breakdown = summary?.breakdown || {};
  const currentBalance = breakdown.currentBalance || 0;
  const expensesTotal = breakdown.spentSoFar || 0;
  const monthlyPlan = Math.max(0, (breakdown.monthlyIncome || 0) - (breakdown.fixedBills || 0) - (breakdown.savingsTarget || 0));
  const usedPercent = monthlyPlan ? Math.min(100, (expensesTotal / monthlyPlan) * 100) : 0;
  const displayName = user.displayName || user.username || 'Finset user';

  return (
    <main className={styles.page}>
      <header className={styles.heading}>
        <div>
          <span className={styles.kicker}>Personal ledger</span>
          <h1>Overview</h1>
          <p>Good to see you, {displayName}.</p>
        </div>
        <button className={styles.addButton} onClick={() => setModalOpen(true)}>
          <Plus size={16} /> Add entry
        </button>
      </header>

      {loading ? (
        <div className={styles.skeletonStrip} role="status" aria-label="Loading overview">
          <i /><i /><i />
        </div>
      ) : loadError ? (
        <section role="alert" className={styles.transactionsPanel} style={{ padding: 20 }}>
          <p className={styles.empty}>{loadError}</p>
          <button className={styles.addButton} onClick={loadData}>Try again</button>
        </section>
      ) : (
        <>
          <section className={styles.moneySection} aria-label="Money summary">
            <div className={styles.carouselHint}>
              <span>Swipe to view your cards</span>
              <span className={styles.carouselDots} aria-hidden="true">
                <i className={activeCard === 0 ? styles.dotActive : ''} />
                <i className={activeCard === 1 ? styles.dotActive : ''} />
              </span>
            </div>
            <div className={styles.moneyStrip} ref={cardsRef} onScroll={onCardScroll}>
              <Link to="/settings" className={styles.summaryBlock}>
                <div className={styles.cardNameRow}>
                  <span className={styles.cardBrand}>FINSET</span>
                  <span className={styles.cardOwner}>{displayName}</span>
                </div>
                <div className={styles.blockHead}>
                  <span className={styles.blockLabel}>Current balance</span>
                  <span className={styles.blockIcon}><CircleDollarSign size={16} /></span>
                </div>
                <strong className={styles.primaryAmount}>{money(currentBalance)}<small>available now</small></strong>
                <div className={styles.blockDetails}>
                  <span>Recorded income <b>{money(breakdown.recordedIncome)}</b></span>
                  <span>Recorded spending <b>{money(breakdown.recordedExpenses)}</b></span>
                </div>
                <span className={styles.editHint}>Edit starting balance <ArrowRight size={13} /></span>
              </Link>

              <Link to="/transactions" className={styles.summaryBlock}>
                <div className={styles.cardNameRow}>
                  <span className={styles.cardBrand}>FINSET</span>
                  <span className={styles.cardOwner}>{displayName}</span>
                </div>
                <div className={styles.blockHead}>
                  <span className={styles.blockLabel}>Used this month</span>
                  <span className={styles.blockIcon}><ReceiptText size={16} /></span>
                </div>
                <strong className={styles.primaryAmount}>{money(expensesTotal)}</strong>
                <div className={styles.targetRow}>
                  <span>Monthly plan</span>
                  <b>{monthlyPlan ? money(monthlyPlan) : 'Not set'}</b>
                </div>
                <div className={styles.progress} aria-label={`${Math.round(usedPercent)} percent of monthly plan used`}>
                  <i style={{ width: `${usedPercent}%` }} />
                </div>
                <span className={styles.editHint}>{monthlyPlan ? `${Math.round(usedPercent)}% of plan used` : 'Set a monthly plan in settings'} <ArrowRight size={13} /></span>
              </Link>

              <Link to="/settings" className={styles.summaryBlock}>
                <div className={styles.cardNameRow}>
                  <span className={styles.cardBrand}>FINSET</span>
                  <span className={styles.cardOwner}>{displayName}</span>
                </div>
                <div className={styles.blockHead}>
                  <span className={styles.blockLabel}>Safe to spend today</span>
                  <span className={styles.blockIcon}><PiggyBank size={16} /></span>
                </div>
                <strong className={styles.primaryAmount}>{money(summary?.amount)}</strong>
                <div className={styles.safeRow}>
                  <span>Days remaining</span>
                  <b>{breakdown.daysRemaining || 0}</b>
                </div>
                <span className={styles.daysLeft}>Based on your income, bills and savings plan.</span>
              </Link>
            </div>
          </section>

          <section className={styles.transactionsPanel}>
            <div className={styles.panelHeading}>
              <div><span className={styles.kicker}>Latest activity</span><h2>Recent transactions</h2></div>
              <Link to="/transactions">View all <ArrowRight size={14} /></Link>
            </div>
            {transactions.length ? (
              <div className={styles.tableWrap}>
                <table className={styles.table}>
                  <thead><tr><th>Date</th><th>Transaction</th><th>Category</th><th>Payment</th><th className={styles.amountHeader}>Amount</th><th><span className={styles.srOnly}>Actions</span></th></tr></thead>
                  <tbody>
                    {transactions.map((transaction) => (
                      <tr key={transaction._id}>
                        <td className={styles.dateCell}>{new Date(transaction.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}</td>
                        <td><span className={styles.merchant}>{transaction.merchant || transaction.note || 'General'}</span><span className={styles.entryType}>{transaction.type === 'income' ? 'Received' : 'Spent'}</span></td>
                        <td><span className={styles.category}>{transaction.category}</span></td>
                        <td className={styles.paymentCell}>{transaction.paymentMode || '—'}</td>
                        <td className={`${styles.amountCell} ${transaction.type === 'income' ? styles.incomeAmount : styles.expenseAmount}`}>
                          {transaction.type === 'income' ? '+' : '−'}{money(transaction.amount)}
                        </td>
                        <td className={styles.actionCell}>
                          <button type="button" onClick={() => removeTransaction(transaction)} aria-label={`Delete ${transaction.merchant || 'transaction'}`}>
                            <Trash2 size={15} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <p className={styles.empty}>No activity for this month yet. Add an entry to get started.</p>}
          </section>
        </>
      )}

      {modalOpen && <AddTransactionModal onClose={() => setModalOpen(false)} onSaved={loadData} />}
    </main>
  );
};

export default Overview;
