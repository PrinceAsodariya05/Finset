import React, { useState, useEffect } from 'react';
import { ArrowDownRight, ArrowUpRight, BarChart3 } from 'lucide-react';
import { fetchMonthComparison } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useSelectedMonth } from '../../hooks/useSelectedMonth';
import styles from './Analytics.module.css';

const Analytics = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();
  const month = useSelectedMonth();

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const response = await fetchMonthComparison(month);
        setData(response.data);
      } catch (err) {
        showToast('Error loading analytics', 'error');
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [month, showToast]);

  if (loading) return <main className={`${styles.page} ${styles.loading}`}>Loading analytics…</main>;
  if (!data) return <main className={`${styles.page} ${styles.loading}`}>No data available for comparison.</main>;

  const { categoryDeltas, totalDeltaPercent } = data;
  const maxMerchantAmount = Math.max(...(data.top5Merchants || []).map((merchant) => merchant.amount), 1);

  return (
    <main className={styles.page}>
      <header className={styles.pageHeading}>
        <span className={styles.kicker}>Understand your patterns</span>
        <h1>Spending analytics</h1>
        <p>Compare your spending for the same dates across two months.</p>
      </header>

      <div className={styles.summary}>
        <div className={styles.summaryIcon}><BarChart3 size={20} /></div>
        <div className="flex items-center gap-4">
          <div className={`${styles.delta} ${totalDeltaPercent > 0 ? styles.up : styles.down}`}>
            {totalDeltaPercent > 0 ? <ArrowUpRight size={22} /> : <ArrowDownRight size={22} />}
            {totalDeltaPercent > 0 ? '+' : ''}{totalDeltaPercent.toFixed(1)}%
          </div>
          <div><h2>Spending change</h2><p>Compared with the same date range last month</p></div>
        </div>
      </div>

      <div className={styles.columns}>
      <section className={styles.panel}>
        <h2>Category breakdown</h2>
        <p className={styles.caption}>Current month compared with the same period last month.</p>
        <div className={styles.categories}>
          {categoryDeltas.map((cat, i) => (
            <div className={styles.category} key={cat.category || i}>
              <div className={styles.categoryTop}><strong>{cat.category}</strong><span className={cat.changePercent > 0 ? styles.up : styles.down}>{cat.changePercent > 0 ? '+' : ''}{cat.changePercent.toFixed(1)}%</span></div>
              <div className={styles.track}><i className={cat.changePercent > 0 ? styles.trackUp : styles.trackDown} style={{ width: `${Math.max(3, Math.min(100, Math.abs(cat.changePercent)))}%` }} /></div>
              <div className={styles.amounts}><span>Previous ₹{cat.previous.toLocaleString('en-IN')}</span><strong>Current ₹{cat.current.toLocaleString('en-IN')}</strong></div>
            </div>
          ))}
        </div>
      </section>
      <section className={styles.panel}>
        <h2>Top merchants</h2>
        <p className={styles.caption}>Where your money went this month.</p>
        <div className={styles.merchants}>
          {(data.top5Merchants || []).length ? data.top5Merchants.map((merchant) => (
            <div className={styles.merchant} key={merchant.name}>
              <div><strong>{merchant.name}</strong><span>₹{merchant.amount.toLocaleString('en-IN')}</span></div>
              <div className={styles.track}><i style={{ width: `${Math.max(4, (merchant.amount / maxMerchantAmount) * 100)}%` }} /></div>
            </div>
          )) : <p className={styles.empty}>Add transactions to see your top merchants.</p>}
        </div>
      </section>
      </div>
    </main>
  );
};

export default Analytics;
