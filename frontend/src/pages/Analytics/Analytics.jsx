import React, { useState, useEffect } from 'react';
import { useToast } from '../../context/ToastContext';
import { useSelectedMonth } from '../../hooks/useSelectedMonth';
import {
  ArrowDownRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Brush,
} from 'recharts';
import styles from './Analytics.module.css';

const Analytics = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();
  const month = useSelectedMonth();
  const [period, setPeriod] = useState('1Y');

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

  const { categoryDeltas, totalDeltaPercent, top5Merchants, currentMonth, lastMonth } = data;

  const handlePeriodChange = (newPeriod) => {
    setPeriod(newPeriod);
  };

  const formatAmount = (value) => `₹${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

  return (
    <main className={styles.page}>
      <header className={styles.pageHeading}>
        <span className={styles.kicker}>Understand your patterns</span>
        <h1>Spending analytics</h1>
        <p>Compare your spending for the same dates across two months.</p>
      </header>

      <div className={styles.summary}>
        <div className={styles.summaryIcon}><svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M12 20V10M5 16l7-7 7 7"/></svg></div>
        <div className="flex items-center gap-4">
          <div className={`${styles.delta} ${totalDeltaPercent > 0 ? styles.up : styles.down}`}>
            {totalDeltaPercent > 0 ? <ArrowUpRight size={22} /> : <ArrowDownRight size={22} />}
            {totalDeltaPercent > 0 ? '+' : ''}{totalDeltaPercent.toFixed(1)}%
          </div>
          <div><h2>Spending change</h2><p>Compared with the same date range last {period} period</p></div>
        </div>
      </div>

      <div className={styles.columns}>
        <section className={styles.panel}>
          <h2>Category breakdown</h2>
          <p className={styles.caption}>Current month compared with the same period last {period} period.</p>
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
            {(top5Merchants || []).length ? top5Merchants.map((merchant) => (
              <div className={styles.merchant} key={merchant.name}>
                <div><strong>{merchant.name}</strong><span>₹{merchant.amount.toLocaleString('en-IN')}</span></div>
                <div className={styles.track}><i style={{ width: `${Math.max(4, (merchant.amount / (top5Merchants.reduce((a, b) => a + b.amount, 0) || 1) * 100))}%` }} /></div>
              </div>
            )) : <p className={styles.empty}>Add transactions to see your top merchants.</p>}
          </div>
        </section>
      </div>

      <section className={styles.chartSection}>
        <h2>Income vs Spending Over Time</h2>
        <p className={styles.chartCaption}>Same period across two months</p>

        {currentMonth && lastMonth && (
          <div className={styles.chartContainer}>
            <ResponsiveContainer width="100%" height={400}>
              <LineChart data={currentMonth} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" strokeDasharray="3 3" label={{ valueFormat: (d) => d.slice(-5) }} />
                <YAxis label={{ valueFormat: (d) => formatAmount(d) }} />
                <Tooltip />
                <Legend />

                {/* Income line */}
                <Line type="monotone" dataKey="income" stroke="#3DF5B5" strokeWidth={2} fill="none" />
                <Area type="monotone" dataKey="income" fill="#3DF5B5" fillOpacity={0.15} />

                {/* Spending line */}
                <Line type="monotone" dataKey="expenses" stroke="#FF6FA5" strokeWidth={2} fill="none" />
                <Area type="monotone" dataKey="expenses" fill="#FF6FA5" fillOpacity={0.15} />

                <Brush dataKey="date" height={30} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>
    </main>
  );
};

export default Analytics;
