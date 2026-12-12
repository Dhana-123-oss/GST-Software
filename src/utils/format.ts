export const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export const monthLabel = (year: number, month: number) => `${MONTHS[month - 1]} ${year}`;

const money = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const formatMoney = (value: number | null | undefined) => money.format(value ?? 0);

export const formatDate = (iso: string) => {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
};

export const formatDateTime = (iso: string) => new Date(iso).toLocaleString('en-IN');

export const rateLabel = (rate: number) => `${rate}%`;
