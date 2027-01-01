import { useCallback, useEffect, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { useSelectedMonth } from '../../hooks/useSelectedMonth';
import { fetchMonthComparison } from '../../services/api';
import styles from './Analytics.module.css';

const money = (value) => `₹${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

const Analytics = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const { showToast } = useToast();
  const month = useSelectedMonth();

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const response = await fetchMonthComparison(month);
      setData(response.data);
    } catch (error) {
      setLoadError(error.message || 'Could not load analytics.');
      showToast(error.message || 'Could not load analytics.', 'error');
    } finally {
      setLoading(false);
    }
  }, [month, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading) return <main className={`${styles.page} ${styles.loading}`} role="status">Loading analytics…</main>;
  if (loadError) {
    return (
      <main className={styles.page}>
        <section className={styles.panel} role="alert">
          <p className={styles.empty}>{loadError}</p>
          <button type="button" onClick={loadData}>Try again</button>
        </section>
      </main>
    );
  }
  if (!data) return <main className={`${styles.page} ${styles.loading}`}>No analytics available.</main>;

  const { categoryDeltas = [], totalDeltaPercent = 0, top5Merchants = [], currentMonth, lastMonth } = data;
  const deltaTone = totalDeltaPercent > 0 ? styles.up : totalDeltaPercent < 0 ? styles.down : '';
  const DeltaIcon = totalDeltaPercent > 0 ? ArrowUpRight : totalDeltaPercent < 0 ? ArrowDownRight : Minus;
  const totalMerchantSpend = top5Merchants.reduce((total, merchant) => total + Number(merchant.amount || 0), 0);

  return (
    <main className={styles.page}>
      <header className={styles.pageHeading}>
        <span className={styles.kicker}>Understand your patterns</span>
        <h1>Spending analytics</h1>
        <p>Compare spending with the same dates in the previous month.</p>
      </header>

      <section className={styles.summary}>
        <div className={styles.summaryIcon}><DeltaIcon size={20} /></div>
        <div>
          <div className={`${styles.delta} ${deltaTone}`}>
            {totalDeltaPercent > 0 ? '+' : ''}{Number(totalDeltaPercent).toFixed(1)}%
          </div>
          <h2>Spending change</h2>
          <p>{money(currentMonth?.totalSpend)} this month · {money(lastMonth?.totalSpend)} in the matching period last month</p>
        </div>
      </section>

      <div className={styles.columns}>
        <section className={styles.panel}>
          <h2>Category breakdown</h2>
          <p className={styles.caption}>Changes compared with the same date range last month.</p>
          {categoryDeltas.length ? (
            <div className={styles.categories}>
              {categoryDeltas.map((category) => (
                <div className={styles.category} key={category.category}>
                  <div className={styles.categoryTop}>
                    <strong>{category.category}</strong>
                    <span className={category.changePercent > 0 ? styles.up : styles.down}>
                      {category.changePercent > 0 ? '+' : ''}{Number(category.changePercent || 0).toFixed(1)}%
                    </span>
                  </div>
                  <div className={styles.track}>
                    <i
                      className={category.changePercent > 0 ? styles.trackUp : styles.trackDown}
                      style={{ width: `${Math.max(3, Math.min(100, Math.abs(Number(category.changePercent) || 0)))}%` }}
                    />
                  </div>
                  <div className={styles.amounts}>
                    <span>Previous {money(category.previous)}</span>
                    <strong>Current {money(category.current)}</strong>
                  </div>
                </div>
              ))}
            </div>
          ) : <p className={styles.empty}>Add expenses to compare category spending.</p>}
        </section>

        <section className={styles.panel}>
          <h2>Top merchants</h2>
          <p className={styles.caption}>Where your money went this month.</p>
          {top5Merchants.length ? (
            <div className={styles.merchants}>
              {top5Merchants.map((merchant) => (
                <div className={styles.merchant} key={merchant.name}>
                  <div><strong>{merchant.name}</strong><span>{money(merchant.amount)}</span></div>
                  <div className={styles.track}>
                    <i style={{ width: `${Math.max(4, Number(merchant.amount || 0) / (totalMerchantSpend || 1) * 100)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          ) : <p className={styles.empty}>Add transactions to see your top merchants.</p>}
        </section>
      </div>
    </main>
  );
};

export default Analytics;
