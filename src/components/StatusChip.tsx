import { Chip } from '@mui/material';
import type { BooksMonthStatus, InvoiceStatus, ClientStatus } from '../api/types';

const BOOK_LABELS: Record<BooksMonthStatus, { label: string; color: 'default' | 'info' | 'warning' | 'success' }> = {
  Open: { label: 'Open', color: 'info' },
  InReview: { label: 'In review', color: 'warning' },
  Locked: { label: 'Locked', color: 'success' },
};

export default function StatusChip({ status }: { status: BooksMonthStatus | InvoiceStatus | ClientStatus }) {
  const book = BOOK_LABELS[status as BooksMonthStatus];
  if (book) return <Chip size="small" label={book.label} color={book.color} variant="outlined" />;
  const ok = status === 'Verified' || status === 'Active';
  return <Chip size="small" label={status} color={ok ? 'success' : 'default'} variant="outlined" />;
}
