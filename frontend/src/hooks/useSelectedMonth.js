import { useEffect, useState } from 'react';

export const getSelectedMonth = () => (
  localStorage.getItem('finset-month') || new Date().toISOString().slice(0, 7)
);

export const setSelectedMonth = (month) => {
  localStorage.setItem('finset-month', month);
  window.dispatchEvent(new Event('finset:month-change'));
};

export const useSelectedMonth = () => {
  const [month, setMonth] = useState(getSelectedMonth);

  useEffect(() => {
    const updateMonth = () => setMonth(getSelectedMonth());
    window.addEventListener('finset:month-change', updateMonth);
    window.addEventListener('storage', updateMonth);
    return () => {
      window.removeEventListener('finset:month-change', updateMonth);
      window.removeEventListener('storage', updateMonth);
    };
  }, []);

  return month;
};
