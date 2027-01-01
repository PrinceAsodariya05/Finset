import { Link } from 'react-router-dom';
import { ArrowRight, WalletCards } from 'lucide-react';
import styles from './Landing.module.css';

const Landing = () => {
  return (
    <main className={styles.landing}>
      <nav className={styles.nav}>
        <Link to="/" className={styles.brand}>
          <span className={styles.brandMark}><WalletCards size={20} /></span>
          Finset
        </Link>
        <div className={styles.navActions}>
          <Link to="/login" className={styles.signIn}>Sign in</Link>
          <Link to="/signup" className={styles.navCta}>Get started</Link>
        </div>
      </nav>

      <section className={styles.hero}>
        <div className={styles.heroCopy}>
          <span className={styles.eyebrow}>Personal finance, made clear</span>
          <h1>A clear record of what you earn and spend.</h1>
          <p>Enter your own amounts, review your monthly ledger and make decisions from numbers you recognize.</p>
          <div className={styles.actions}>
            <Link to="/signup" className={styles.primaryCta}>Start for free <ArrowRight size={18} /></Link>
            <Link to="/login" className={styles.secondaryCta}>Sign in</Link>
          </div>
        </div>

        <aside className={styles.workflow} aria-label="How Finset works">
          <div className={styles.workflowHeader}>
            <strong>Your ledger</strong>
            <span>Built from your entries</span>
          </div>
          <div className={styles.workflowRows}>
            <div className={styles.workflowRow}>
              <span className={styles.step}>01</span>
              <div><strong>Set your monthly plan</strong><p>Add salary, fixed bills and a savings target when you are ready.</p></div>
            </div>
            <div className={styles.workflowRow}>
              <span className={styles.step}>02</span>
              <div><strong>Record money in and out</strong><p>Log a received amount or expense manually, with a category and payment method.</p></div>
            </div>
            <div className={styles.workflowRow}>
              <span className={styles.step}>03</span>
              <div><strong>Compare like periods</strong><p>Review your spending through the same day of the previous month.</p></div>
            </div>
          </div>
          <div className={styles.workflowFoot}>No pre-filled balances. Your ledger starts with your first entry.</div>
        </aside>
      </section>
    </main>
  );
};

export default Landing;
