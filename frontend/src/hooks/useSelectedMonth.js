import { useEffect, useState } from 'react';

export const getSelectedMonth = () => {
  const now = new Date();
  const localMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  return localStorage.getItem('finset-month') || localMonth;
};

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
