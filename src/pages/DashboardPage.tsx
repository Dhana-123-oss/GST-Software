import { useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Alert, Card, CardContent, Chip, Grid, Link, Paper, Stack, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material';
import { api, ApiError } from '../api/http';
import type { DashboardDto } from '../api/types';
import { monthLabel } from '../utils/format';
import StatusChip from '../components/StatusChip';

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <Card>
      <CardContent>
        <Typography variant="body2" color="text.secondary">{label}</Typography>
        <Typography sx={{ fontWeight: 600 }} variant="h4">{value}</Typography>
      </CardContent>
    </Card>
  );
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardDto | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<DashboardDto>('/dashboard').then(setData).catch((e) => setError(e instanceof ApiError ? e.message : 'Failed to load dashboard.'));
  }, []);

  if (error) return <Alert severity="error">{error}</Alert>;
  if (!data) return null;

  return (
    <Stack spacing={3}>
      <Typography sx={{ fontWeight: 600 }} variant="h5">Dashboard</Typography>
      <Grid container spacing={2}>
        <Grid size={{ xs: 6, md: 3 }}><Stat label="GST registrations" value={data.registrations} /></Grid>
        <Grid size={{ xs: 6, md: 3 }}><Stat label="Books open" value={data.booksOpen} /></Grid>
        <Grid size={{ xs: 6, md: 3 }}><Stat label="Books in review" value={data.booksInReview} /></Grid>
        <Grid size={{ xs: 6, md: 3 }}><Stat label="Books locked" value={data.booksLocked} /></Grid>
        <Grid size={{ xs: 6, md: 3 }}><Stat label="Draft invoices" value={data.draftInvoices} /></Grid>
        <Grid size={{ xs: 6, md: 3 }}><Stat label="Verified invoices" value={data.verifiedInvoices} /></Grid>
      </Grid>

      <Typography variant="h6">Recent books</Typography>
      <Paper variant="outlined" sx={{ overflowX: 'auto' }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Client / Registration</TableCell>
              <TableCell>GSTIN</TableCell>
              <TableCell>Month</TableCell>
              <TableCell>Status</TableCell>
              <TableCell align="right">Drafts</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {data.recent.length === 0 && (
              <TableRow><TableCell colSpan={5} align="center">No books yet.</TableCell></TableRow>
            )}
            {data.recent.map((r) => (
              <TableRow key={r.booksMonthId} hover>
                <TableCell>
                  <Link component={RouterLink} to={`/books/${r.booksMonthId}`}>{r.legalName}</Link>
                </TableCell>
                <TableCell>{r.gstin}</TableCell>
                <TableCell>{monthLabel(r.year, r.month)}</TableCell>
                <TableCell><StatusChip status={r.status} /></TableCell>
                <TableCell align="right">
                  {r.draftCount > 0 ? <Chip size="small" color="warning" label={r.draftCount} /> : 0}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Paper>
    </Stack>
  );
}
