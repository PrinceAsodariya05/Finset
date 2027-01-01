import { useState } from 'react';
import { FileUp } from 'lucide-react';
import { importCSV } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import styles from './Import.module.css';

const Import = () => {
  const [file, setFile] = useState(null);
  const [importing, setImporting] = useState(false);
  const { showToast } = useToast();

  const handleUpload = async () => {
    if (!file) return;
    setImporting(true);
    try {
      const response = await importCSV(file);
      showToast(response.message, 'success');
      setFile(null);
    } catch (error) {
      showToast(error.message || 'Could not import this file.', 'error');
    } finally {
      setImporting(false);
    }
  };

  return (
    <main className={styles.page}>
      <header className={styles.heading}>
        <span className={styles.kicker}>Bring your records in</span>
        <h1>Import statement</h1>
        <p>Upload a CSV. UPI narrations are normalized and duplicate rows are skipped.</p>
      </header>
      <section className={styles.panel}>
        <h2>Bank statement CSV</h2>
        <p className={styles.description}>
          Select a statement file. Finset reads the date, description and amount columns and adds each row once.
        </p>
        <div className={styles.dropArea}>
          <input
            type="file"
            id="csv-file"
            accept=".csv"
            onChange={(event) => setFile(event.target.files?.[0] || null)}
            className={styles.fileInput}
          />
          <FileUp size={24} aria-hidden="true" />
          <label htmlFor="csv-file" className={styles.fileLabel}>
            {file ? 'Choose a different CSV' : 'Choose a CSV file'}
          </label>
          {file && <span className={styles.fileName}>{file.name}</span>}
        </div>
        <button onClick={handleUpload} disabled={!file || importing} className={styles.uploadButton}>
          {importing ? 'Importing…' : 'Import CSV'}
        </button>
        <p className={styles.tip}><strong>Required columns:</strong> date, description, amount.</p>
      </section>
    </main>
  );
};

export default Import;
