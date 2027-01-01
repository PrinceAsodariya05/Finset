import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CircleDollarSign, PiggyBank, Plus, ReceiptText, Trash2 } from 'lucide-react';
import AddTransactionModal from '../../components/AddTransactionModal';
import styles from './Overview.module.css';

const money = (value) => `₹${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

const Overview = () => {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('finset-user') || '{}'); } catch { return {}; }
  });

  const loadData = useCallback(async () => {
    setLoading(false);
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const currentBalance = 0;
  const incomeTotal = 0;
  const expensesTotal = 0;

  if (loading) {
    return <main className="page"><div className="skeletonStrip"><i /><i /><i /></div><div className="skeletonTable" /></main>;
  }

  return (
    <main className="page">
      <header className="heading">
        <span className="kicker">Personal ledger</span>
        <h1>Overview</h1>
        <p>Good to see you, {user.displayName || user.username || 'Prince'}.</p>
        <button className="addButton" onClick={() => setModalOpen(true)}>
          <Plus size={16} /> Entry
        </button>
      </header>

      <section className="moneySection" aria-label="Money summary">
        <div className="moneyStrip">
          <Link to="/settings" className="summaryBlock">
            <div className="cardNameRow"><span className="cardBrand">FINSET</span><span className="cardOwner">{user.displayName || user.username || 'Personal account'}</span></div>
            <div className="blockHead"><span className="blockLabel">Current balance</span><span className="blockIcon"><CircleDollarSign size={16} /></span></div>
            <strong className="primaryAmount">{money(currentBalance)}<small>available now</small></strong>
            <div className="blockDetails">
              <span>Recorded net <b>{money(incomeTotal - expensesTotal)}</b></span>
            </div>
            <span className="editHint">Edit starting balance <ArrowRight size={13} /></span>
          </Link>

          <Link to="/settings" className="summaryBlock">
            <div className="cardNameRow"><span className="cardBrand">FINSET</span><span className="cardOwner">{user.displayName || user.username || 'Personal account'}</span></div>
            <div className="blockHead"><span className="blockLabel">MTD expenses</span><span className="blockIcon"><ReceiptText size={16} /></span></div>
            <strong className="primaryAmount">{money(expensesTotal)}</strong>
          </Link>

          <Link to="/settings" className="summaryBlock">
            <div className="cardNameRow"><span className="cardBrand">FINSET</span><span className="cardOwner">{user.displayName || user.username || 'Personal account'}</span></div>
            <div className="blockHead"><span className="blockLabel">Savings / wealth</span><span className="blockIcon"><PiggyBank size={16} /></span></div>
            <strong className="primaryAmount">{money(0)}</strong>
          </Link>
        </div>
      </section>

      {modalOpen && <AddTransactionModal onClose={() => setModalOpen(false)} />}
    </main>
  );
};

export default Overview;