import { useEffect, useState, type FormEvent } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
  Alert, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, FormControl, Grid, InputLabel,
  Link, MenuItem, Paper, Select, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import { api, ApiError } from '../api/http';
import type { ClientDto, RegistrationDto, RegistrationRequest, RegistrationType, FilingFrequency } from '../api/types';
import { useAuth } from '../auth/AuthContext';

function RegistrationForm({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [clients, setClients] = useState<ClientDto[]>([]);
  const [registrations, setRegistrations] = useState<RegistrationDto[]>([]);
  const [form, setForm] = useState<RegistrationRequest>({
    clientId: '', gstin: '', legalName: '', registrationType: 'Regular', filingFrequency: 'Monthly', isActive: true,
  });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<ClientDto[]>('/clients')
      .then((rows) => setClients(rows.filter((c) => c.status === 'Active')))
      .catch((e) => setError(e instanceof ApiError ? e.message : 'Failed to load clients.'));
    api<RegistrationDto[]>('/registrations')
      .then(setRegistrations)
      .catch(() => setRegistrations([]));
  }, []);

  // Fill GSTIN and legal name from the client's latest registration; fall back to the business name.
  const selectClient = (clientId: string) => {
    const client = clients.find((c) => c.id === clientId);
    const existing = registrations.find((r) => r.clientId === clientId);
    setForm({
      ...form,
      clientId,
      gstin: existing?.gstin ?? '',
      legalName: existing?.legalName ?? client?.businessName ?? '',
    });
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api('/registrations', 'POST', {
        ...form,
        gstin: form.gstin.trim().toUpperCase(),
        legalName: form.legalName.trim(),
      });
      onSaved();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save the registration.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm">
      <form onSubmit={submit}>
        <DialogTitle>New GST registration</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {error && <Alert severity="error">{error}</Alert>}
            <FormControl fullWidth required>
              <InputLabel id="reg-client">Client</InputLabel>
              <Select labelId="reg-client" label="Client" value={form.clientId}
                onChange={(e) => selectClient(e.target.value)}>
                {clients.map((c) => (
                  <MenuItem key={c.id} value={c.id}>{c.clientCode} — {c.businessName}</MenuItem>
                ))}
              </Select>
            </FormControl>
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField fullWidth label="GSTIN" required slotProps={{ htmlInput: { maxLength: 15 } }} value={form.gstin}
                  onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })} />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField fullWidth label="Legal name" required value={form.legalName}
                  onChange={(e) => setForm({ ...form, legalName: e.target.value })} />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <FormControl fullWidth>
                  <InputLabel id="reg-type">Registration type</InputLabel>
                  <Select labelId="reg-type" label="Registration type" value={form.registrationType}
                    onChange={(e) => setForm({ ...form, registrationType: e.target.value as RegistrationType })}>
                    <MenuItem value="Regular">Regular</MenuItem>
                    <MenuItem value="Composition">Composition</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <FormControl fullWidth>
                  <InputLabel id="reg-freq">Filing frequency</InputLabel>
                  <Select labelId="reg-freq" label="Filing frequency" value={form.filingFrequency}
                    onChange={(e) => setForm({ ...form, filingFrequency: e.target.value as FilingFrequency })}>
                    <MenuItem value="Monthly">Monthly</MenuItem>
                    <MenuItem value="Quarterly">Quarterly</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
            </Grid>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={busy || !form.clientId}>Save</Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

export default function RegistrationsPage() {
  const { hasRole } = useAuth();
  const [rows, setRows] = useState<RegistrationDto[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'' | RegistrationType>('');
  const [filingFilter, setFilingFilter] = useState<'' | FilingFrequency>('');
  const [activeFilter, setActiveFilter] = useState<'' | 'true' | 'false'>('');
  const [reloadKey, setReloadKey] = useState(0);
  const hasFilters = search !== '' || typeFilter !== '' || filingFilter !== '' || activeFilter !== '';

  useEffect(() => {
    const params = new URLSearchParams();
    if (search.trim()) params.set('q', search.trim());
    if (typeFilter) params.set('registrationType', typeFilter);
    if (filingFilter) params.set('filingFrequency', filingFilter);
    if (activeFilter) params.set('isActive', activeFilter);
    let ignore = false;
    const timer = setTimeout(() => {
      const query = params.toString();
      api<RegistrationDto[]>(`/registrations${query ? `?${query}` : ''}`)
        .then((data) => { if (!ignore) { setRows(data); setError(null); } })
        .catch((e) => { if (!ignore) setError(e instanceof ApiError ? e.message : 'Failed to load registrations.'); });
    }, 250);
    return () => { ignore = true; clearTimeout(timer); };
  }, [search, typeFilter, filingFilter, activeFilter, reloadKey]);

  return (
    <Stack spacing={2}>
      <Stack sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 1 }} direction="row" spacing={2}>
        <Typography variant="h5" sx={{ fontWeight: 600, flexGrow: 1 }}>GST registrations</Typography>
        {hasRole('Admin', 'Auditor') && (
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setCreating(true)}>
            New registration
          </Button>
        )}
      </Stack>
      {error && <Alert severity="error">{error}</Alert>}
      <Paper variant="outlined" sx={{ p: 2 }}>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ alignItems: { md: 'center' } }}>
          <TextField size="small" label="Search client, GSTIN, legal name" value={search}
            onChange={(e) => setSearch(e.target.value)} sx={{ flexGrow: 1, minWidth: 240 }} />
          <FormControl size="small" sx={{ minWidth: 150 }}>
            <InputLabel id="filter-type">Type</InputLabel>
            <Select labelId="filter-type" label="Type" value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as '' | RegistrationType)}>
              <MenuItem value="">All</MenuItem>
              <MenuItem value="Regular">Regular</MenuItem>
              <MenuItem value="Composition">Composition</MenuItem>
            </Select>
          </FormControl>
          <FormControl size="small" sx={{ minWidth: 150 }}>
            <InputLabel id="filter-freq">Filing</InputLabel>
            <Select labelId="filter-freq" label="Filing" value={filingFilter}
              onChange={(e) => setFilingFilter(e.target.value as '' | FilingFrequency)}>
              <MenuItem value="">All</MenuItem>
              <MenuItem value="Monthly">Monthly</MenuItem>
              <MenuItem value="Quarterly">Quarterly</MenuItem>
            </Select>
          </FormControl>
          <FormControl size="small" sx={{ minWidth: 130 }}>
            <InputLabel id="filter-active">Active</InputLabel>
            <Select labelId="filter-active" label="Active" value={activeFilter}
              onChange={(e) => setActiveFilter(e.target.value as '' | 'true' | 'false')}>
              <MenuItem value="">All</MenuItem>
              <MenuItem value="true">Yes</MenuItem>
              <MenuItem value="false">No</MenuItem>
            </Select>
          </FormControl>
          <Button disabled={!hasFilters} onClick={() => {
            setSearch(''); setTypeFilter(''); setFilingFilter(''); setActiveFilter('');
          }}>Clear</Button>
        </Stack>
      </Paper>
      <Paper variant="outlined" sx={{ overflowX: 'auto' }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Client</TableCell>
              <TableCell>GSTIN</TableCell>
              <TableCell>Legal name</TableCell>
              <TableCell>Type</TableCell>
              <TableCell>Filing</TableCell>
              <TableCell>Active</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} align="center">
                  {hasFilters ? 'No registrations match the filters.' : 'No registrations you can access.'}
                </TableCell>
              </TableRow>
            )}
            {rows.map((r) => (
              <TableRow key={r.id} hover>
                <TableCell>{r.clientCode} — {r.clientName}</TableCell>
                <TableCell>
                  <Link component={RouterLink} to={`/registrations/${r.id}`}>{r.gstin}</Link>
                </TableCell>
                <TableCell>{r.legalName}</TableCell>
                <TableCell>{r.registrationType}</TableCell>
                <TableCell>{r.filingFrequency}</TableCell>
                <TableCell>
                  {r.isActive
                    ? <Chip size="small" color="success" variant="outlined" label="Yes" />
                    : <Chip size="small" variant="outlined" label="No" />}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Paper>
      {creating && (
        <RegistrationForm onClose={() => setCreating(false)}
          onSaved={() => { setCreating(false); setReloadKey((k) => k + 1); }} />
      )}
    </Stack>
  );
}
