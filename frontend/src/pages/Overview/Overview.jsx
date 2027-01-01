import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CircleDollarSign, PiggyBank, Plus, ReceiptText, Trash2 } from 'lucide-react';
import {
  addTransaction,
  deleteTransaction,
  fetchMonthComparison,
  fetchSafeToSpend,
  fetchTransactions,
  restoreTransaction
} from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useSelectedMonth } from '../../hooks/useSelectedMonth';
import AddTransactionModal from '../../components/AddTransactionModal';
import styles from './Overview.module.css';

const money = (value) => `₹${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
const entryBuckets = ['Fixed/Must-Pay', 'Variable/Discretionary', 'Savings/Wealth'];

const Overview = () => {
  const [finance, setFinance] = useState(null);
  const [comparison, setComparison] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [quickAdd, setQuickAdd] = useState('');
  const [quickType, setQuickType] = useState('expense');
  const [paymentMode, setPaymentMode] = useState('auto');
  const [bucket, setBucket] = useState('auto');
  const [quickSaving, setQuickSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState('expense');
  const [activeMobileCard, setActiveMobileCard] = useState(0);
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('finset-user') || '{}'); } catch { return {}; }
  });
  const month = useSelectedMonth();
  const { showToast } = useToast();

  const loadData = useCallback(async () => {
    try {
      const [safeResponse, comparisonResponse, transactionResponse] = await Promise.all([
        fetchSafeToSpend(month),
        fetchMonthComparison(month),
        fetchTransactions({ month })
      ]);
      setFinance(safeResponse.data);
      setComparison(comparisonResponse.data);
      setTransactions((transactionResponse.data || []).slice(0, 8));
      if (safeResponse.user) {
        setUser(safeResponse.user);
        localStorage.setItem('finset-user', JSON.stringify(safeResponse.user));
      }
    } catch (error) {
      showToast(error.message || 'Could not load your overview.', 'error');
    } finally {
      setLoading(false);
    }
  }, [month, showToast]);

  useEffect(() => { loadData(); }, [loadData]);

  const breakdown = finance?.breakdown || {};
  const progress = useMemo(() => breakdown.savingsTarget > 0
    ? Math.min(100, Math.round((breakdown.currentSavings / breakdown.savingsTarget) * 100))
    : 0, [breakdown.currentSavings, breakdown.savingsTarget]);
  const maxMerchantAmount = Math.max(...(comparison?.top5Merchants || []).map((merchant) => merchant.amount), 1);

  const submitQuickAdd = async (event) => {
    event.preventDefault();
    const rawInput = quickAdd.trim();
    if (!rawInput) return;
    const prefixIndicatesIncome = /^(?:\+|received\b|income\b)/i.test(rawInput);
    const incomeDescription = /\b(salary|paycheck|bonus|freelance|dividend|refund|cashback|stipend)\b/i.test(rawInput);
    const type = prefixIndicatesIncome || incomeDescription ? 'income' : quickType;
    setQuickSaving(true);
    try {
      await addTransaction({
        rawInput,
        type,
        ...(paymentMode === 'auto' ? {} : { paymentMode }),
        ...(type === 'income' ? { bucket: 'Income' } : bucket === 'auto' ? {} : { bucket })
      });
      setQuickAdd('');
      setQuickType('expense');
      showToast('Entry added.', 'success');
      await loadData();
    } catch (error) {
      showToast(error.message || 'Could not add that entry.', 'error');
    } finally {
      setQuickSaving(false);
    }
  };

  const deleteRow = async (transaction) => {
    try {
      await deleteTransaction(transaction._id);
      await loadData();
      showToast('Entry deleted.', 'info', 6000, {
        label: 'Undo',
        onClick: async () => {
          try {
            await restoreTransaction(transaction._id);
            await loadData();
            showToast('Entry restored.', 'success');
          } catch (error) {
            showToast(error.message || 'Could not restore this entry.', 'error');
          }
        }
      });
    } catch (error) {
      showToast(error.message || 'Could not delete this entry.', 'error');
    }
  };

  if (loading) {
    return <main className={styles.page}><div className={styles.skeletonStrip}><i /><i /><i /></div><div className={styles.skeletonTable} /></main>;
  }

  return (
    <main className={styles.page}>
      <header className={styles.heading}>
        <div>
          <span className={styles.kicker}>Personal ledger</span>
          <h1>Overview</h1>
          <p>Good to see you, {user.displayName || user.username || 'there'}.</p>
        </div>
        <button className={styles.addButton} onClick={() => { setModalType('expense'); setModalOpen(true); }}>
          <Plus size={16} /> Entry
        </button>
      </header>

      <section className={styles.moneySection} aria-label="Money summary">
        <div className={styles.carouselHint}>
          <span>{activeMobileCard === 0 ? 'Balance' : 'Used this month'}</span>
          <span className={styles.carouselDots} aria-hidden="true"><i className={activeMobileCard === 0 ? styles.dotActive : ''} /><i className={activeMobileCard === 1 ? styles.dotActive : ''} /></span>
          <span>{activeMobileCard === 0 ? 'Swipe for used' : 'Swipe for balance'}</span>
        </div>
        <div className={styles.moneyStrip} onScroll={(event) => setActiveMobileCard(event.currentTarget.scrollLeft > 8 ? 1 : 0)}>
        <Link to="/settings" className={styles.summaryBlock}>
          <div className={styles.cardNameRow}><span className={styles.cardBrand}>FINSET</span><span className={styles.cardOwner}>{user.displayName || user.username || 'Personal account'}</span></div>
          <div className={styles.blockHead}><span className={styles.blockLabel}>Current balance</span><span className={styles.blockIcon}><CircleDollarSign size={16} /></span></div>
          <strong className={styles.primaryAmount}>{money(breakdown.currentBalance)}<small>available now</small></strong>
          <div className={styles.blockDetails}>
            <span>Starting balance <b>{money(breakdown.startingBalance)}</b></span>
            <span>Recorded net <b>{money((breakdown.recordedIncome || 0) - (breakdown.recordedExpenses || 0))}</b></span>
          </div>
          <span className={styles.editHint}>Edit starting balance <ArrowRight size={13} /></span>
        </Link>

        <section className={styles.summaryBlock}>
          <div className={styles.cardNameRow}><span className={styles.cardBrand}>FINSET</span><span className={styles.cardOwner}>{user.displayName || user.username || 'Personal account'}</span></div>
          <div className={styles.blockHead}><span className={styles.blockLabel}>MTD expenses</span><span className={styles.blockIcon}><ReceiptText size={16} /></span></div>
          <strong className={styles.primaryAmount}>{money(breakdown.spentSoFar)}</strong>
          <div className={styles.safeRow}>
            <span>Safe to spend today</span>
            <b>{money(finance?.amount)}<small> / day</small></b>
          </div>
          <span className={styles.daysLeft}>{breakdown.daysRemaining || 0} days remaining this month</span>
        </section>

        <Link to="/settings" className={styles.summaryBlock}>
          <div className={styles.cardNameRow}><span className={styles.cardBrand}>FINSET</span><span className={styles.cardOwner}>{user.displayName || user.username || 'Personal account'}</span></div>
          <div className={styles.blockHead}><span className={styles.blockLabel}>Savings / wealth</span><span className={styles.blockIcon}><PiggyBank size={16} /></span></div>
          <strong className={styles.primaryAmount}>{money(breakdown.currentSavings)}</strong>
          <div className={styles.targetRow}>
            <span>Target <b>{money(breakdown.savingsTarget)}</b></span>
            <b className={styles.percent}>{progress}%</b>
          </div>
          <div className={styles.progress} aria-label={`${progress}% of savings target`}>
            <i style={{ width: `${progress}%` }} />
          </div>
          <span className={styles.editHint}>Edit target <ArrowRight size={13} /></span>
        </Link>
        </div>
      </section>

      <section className={styles.quickEntry} aria-label="Quick entry">
        <form className={styles.quickForm} onSubmit={submitQuickAdd}>
          <label className={styles.quickInputWrap}>
            <span>Quick entry</span>
            <input
              value={quickAdd}
              onChange={(event) => {
                const value = event.target.value;
                setQuickAdd(value);
                if (/^(?:\+|received\b|income\b)/i.test(value.trim())) setQuickType('income');
              }}
              placeholder="120 lunch swiggy · +30000 freelance · 500 train pass"
              aria-label="Quick add a transaction"
            />
          </label>
          <div className={styles.entryControls}>
            <div className={styles.typeToggle} role="group" aria-label="Entry type">
              <button type="button" className={quickType === 'expense' ? styles.selected : ''} onClick={() => setQuickType('expense')}>Expense</button>
              <button type="button" className={quickType === 'income' ? styles.selected : ''} onClick={() => setQuickType('income')}>Received</button>
            </div>
            <label className={styles.selectWrap}>
              <span>Payment</span>
              <select value={paymentMode} onChange={(event) => setPaymentMode(event.target.value)} aria-label="Payment method">
                <option value="auto">Auto</option><option>UPI</option><option>Cash</option><option>Card</option>
              </select>
            </label>
            <label className={styles.selectWrap}>
              <span>Bucket</span>
              <select value={bucket} onChange={(event) => setBucket(event.target.value)} aria-label="Budget bucket" disabled={quickType === 'income'}>
                <option value="auto">Auto</option>
                {entryBuckets.map((entryBucket) => <option key={entryBucket}>{entryBucket}</option>)}
              </select>
            </label>
            <button className={styles.submitEntry} disabled={quickSaving || !quickAdd.trim()}><Plus size={16} /> Add</button>
          </div>
        </form>
        <button className={styles.modalLink} onClick={() => { setModalType(quickType); setModalOpen(true); }}>Open full entry form</button>
      </section>

      <section className={styles.transactionsPanel}>
        <div className={styles.panelHeading}>
          <div><span className={styles.kicker}>Ledger</span><h2>Recent transactions</h2></div>
          <Link to="/transactions">All transactions <ArrowRight size={14} /></Link>
        </div>
        {transactions.length ? (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead><tr><th>Date</th><th>Transaction</th><th>Category</th><th>Payment</th><th className={styles.amountHeader}>Amount</th><th><span className={styles.srOnly}>Actions</span></th></tr></thead>
              <tbody>
                {transactions.map((transaction) => (
                  <tr key={transaction._id}>
                    <td className={styles.dateCell}>{new Date(transaction.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}</td>
                    <td><strong className={styles.merchant}>{transaction.merchant}</strong><span className={styles.entryType}>{transaction.type === 'income' ? 'Received' : 'Spent'}</span></td>
                    <td><strong className={styles.category}>{transaction.category}</strong><span className={styles.entryType}>{transaction.bucket}</span></td>
                    <td className={styles.paymentCell}>{transaction.paymentMode || '—'}</td>
                    <td className={styles.amountCell}>{transaction.type === 'income' ? '+' : '−'}{money(transaction.amount)}</td>
                    <td className={styles.actionCell}><button type="button" onClick={() => deleteRow(transaction)} aria-label={`Delete ${transaction.merchant}`}><Trash2 size={15} /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className={styles.empty}>No entries for this month. Add your first amount above.</p>}
      </section>

      <section className={styles.insightGrid}>
        <article className={styles.insightPanel}>
          <div className={styles.panelHeading}>
            <div><span className={styles.kicker}>Same-day comparison</span><h2>This month vs. last month</h2></div>
            <Link to="/analytics">Details <ArrowRight size={14} /></Link>
          </div>
          {comparison && (
            <div className={styles.comparison}>
              <div className={styles.deltaRow}>
                <strong className={comparison.totalDeltaPercent > 0 ? styles.negativeDelta : comparison.totalDeltaPercent < 0 ? styles.positiveDelta : ''}>
                  {comparison.totalDeltaPercent > 0 ? '+' : ''}{Number(comparison.totalDeltaPercent || 0).toFixed(1)}%
                </strong>
                <span>spend change</span>
              </div>
              <div className={styles.monthTotals}>
                <div><span>This month</span><b>{money(comparison.currentMonth?.totalSpend)}</b></div>
                <div><span>Last month</span><b>{money(comparison.lastMonth?.totalSpend)}</b></div>
              </div>
              <p className={styles.rangeNote}>Compared through the same day of each month.</p>
            </div>
          )}
        </article>

        <article className={styles.insightPanel}>
          <div className={styles.panelHeading}><div><span className={styles.kicker}>Where it went</span><h2>Top merchants</h2></div></div>
          {comparison?.top5Merchants?.length ? (
            <div className={styles.merchantList}>
              {comparison.top5Merchants.slice(0, 5).map((merchant) => (
                <div className={styles.merchantRow} key={merchant.name}>
                  <span>{merchant.name}</span>
                  <div className={styles.merchantTrack}><i style={{ width: `${Math.max(3, (merchant.amount / maxMerchantAmount) * 100)}%` }} /></div>
                  <b>{money(merchant.amount)}</b>
                </div>
              ))}
            </div>
          ) : <p className={styles.empty}>Merchant totals appear after you add expenses.</p>}
        </article>
      </section>

      {modalOpen && <AddTransactionModal initialType={modalType} onClose={() => setModalOpen(false)} onSaved={loadData} />}
    </main>
  );
};

export default Overview;
