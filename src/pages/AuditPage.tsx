import { useEffect, useState } from 'react';
import {
  Alert, Button, MenuItem, Paper, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography,
} from '@mui/material';
import { api, ApiError } from '../api/http';
import type { AuditEntry } from '../api/types';
import { formatDateTime } from '../utils/format';

const TAKE_OPTIONS = [100, 200, 500];

export default function AuditPage() {
  const [rows, setRows] = useState<AuditEntry[]>([]);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [take, setTake] = useState(200);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const params = new URLSearchParams({ take: String(take) });
    if (query) params.set('q', query);
    api<AuditEntry[]>(`/audit?${params.toString()}`)
      .then((data) => {
        if (!cancelled) {
          setRows(data);
          setError(null);
        }
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof ApiError ? e.message : 'Could not load the audit log.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [query, take]);

  return (
    <Stack spacing={2}>
      <Typography sx={{ fontWeight: 600 }} variant="h5">Audit log</Typography>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ alignItems: { sm: 'center' } }}>
        <TextField
          size="small"
          label="Search user, action or entity"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') setQuery(search.trim());
          }}
          sx={{ minWidth: 300 }}
        />
        <Button variant="outlined" onClick={() => setQuery(search.trim())}>Search</Button>
        {query && (
          <Button onClick={() => { setSearch(''); setQuery(''); }}>Clear</Button>
        )}
        <TextField select size="small" label="Show" value={take} onChange={(e) => setTake(Number(e.target.value))} sx={{ minWidth: 120 }}>
          {TAKE_OPTIONS.map((n) => <MenuItem key={n} value={n}>Latest {n}</MenuItem>)}
        </TextField>
      </Stack>
      {error && <Alert severity="error">{error}</Alert>}

      <Paper variant="outlined" sx={{ overflowX: 'auto' }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>When</TableCell>
              <TableCell>User</TableCell>
              <TableCell>Action</TableCell>
              <TableCell>Entity</TableCell>
              <TableCell>Details</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {!loading && rows.length === 0 && (
              <TableRow><TableCell colSpan={5} align="center">No audit entries found.</TableCell></TableRow>
            )}
            {rows.map((r) => (
              <TableRow key={r.id} hover>
                <TableCell sx={{ whiteSpace: 'nowrap' }}>{formatDateTime(r.timestampUtc)}</TableCell>
                <TableCell>{r.userName}</TableCell>
                <TableCell>{r.action}</TableCell>
                <TableCell>{r.entityType} <Typography component="span" variant="caption" color="text.secondary">{r.entityId}</Typography></TableCell>
                <TableCell sx={{ wordBreak: 'break-word', maxWidth: 420 }}>{r.details ?? ''}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Paper>
    </Stack>
  );
}
