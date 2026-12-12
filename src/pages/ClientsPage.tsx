import { useEffect, useState, type FormEvent } from 'react';
import {
  Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, FormControl, Grid, InputLabel,
  MenuItem, Paper, Select, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import { api, ApiError } from '../api/http';
import type { ClientDto, ClientRequest, ClientStatus } from '../api/types';
import { formatDate } from '../utils/format';
import StatusChip from '../components/StatusChip';

const EMPTY: ClientRequest = {
  clientCode: '', businessName: '', proprietorName: null, businessCategory: null, pan: null,
  mobile: null, email: null, address: null, state: 'Tamil Nadu', status: 'Active',
  registrationDate: new Date().toISOString().slice(0, 10),
};

type Draft = Omit<ClientRequest, 'status'> & { status: ClientStatus };

function ClientForm({ initial, onClose, onSaved }: {
  initial: ClientDto | null; onClose: () => void; onSaved: () => void;
}) {
  const [form, setForm] = useState<Draft>(() => (initial ? { ...initial } : { ...EMPTY }));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setForm((f) => ({ ...f, [key]: value }));
  const text = (key: keyof Draft) => ({
    value: (form[key] as string | null) ?? '',
    onChange: (e: { target: { value: string } }) => set(key, (e.target.value || null) as never),
  });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const body: ClientRequest = { ...form, clientCode: form.clientCode.trim(), businessName: form.businessName.trim() };
    try {
      if (initial) await api(`/clients/${initial.id}`, 'PUT', body);
      else await api('/clients', 'POST', body);
      onSaved();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save the client.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="md">
      <form onSubmit={submit}>
        <DialogTitle>{initial ? 'Edit client' : 'New client'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {error && <Alert severity="error">{error}</Alert>}
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, md: 4 }}><TextField fullWidth label="Client code" required {...text('clientCode')} /></Grid>
              <Grid size={{ xs: 12, md: 8 }}><TextField fullWidth label="Business name" required {...text('businessName')} /></Grid>
              <Grid size={{ xs: 12, md: 6 }}><TextField fullWidth label="Proprietor name" {...text('proprietorName')} /></Grid>
              <Grid size={{ xs: 12, md: 6 }}><TextField fullWidth label="Business category" {...text('businessCategory')} /></Grid>
              <Grid size={{ xs: 12, md: 4 }}><TextField fullWidth label="PAN" slotProps={{ htmlInput: { maxLength: 10 } }} {...text('pan')} onChange={(e) => set('pan', (e.target.value.toUpperCase() || null))} /></Grid>
              <Grid size={{ xs: 12, md: 4 }}><TextField fullWidth label="Mobile" {...text('mobile')} /></Grid>
              <Grid size={{ xs: 12, md: 4 }}><TextField fullWidth label="Email" type="email" {...text('email')} /></Grid>
              <Grid size={{ xs: 12 }}><TextField fullWidth multiline minRows={2} label="Address" {...text('address')} /></Grid>
              <Grid size={{ xs: 12, md: 4 }}><TextField fullWidth label="State" required {...text('state')} /></Grid>
              <Grid size={{ xs: 12, md: 4 }}>
                <TextField fullWidth type="date" label="Registration date" required slotProps={{ inputLabel: { shrink: true } }}
                  value={form.registrationDate} onChange={(e) => set('registrationDate', e.target.value)} />
              </Grid>
              <Grid size={{ xs: 12, md: 4 }}>
                <FormControl fullWidth>
                  <InputLabel id="client-status">Status</InputLabel>
                  <Select labelId="client-status" label="Status" value={form.status}
                    onChange={(e) => set('status', e.target.value as ClientStatus)}>
                    <MenuItem value="Active">Active</MenuItem>
                    <MenuItem value="Inactive">Inactive</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
            </Grid>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={busy}>Save</Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

export default function ClientsPage() {
  const [rows, setRows] = useState<ClientDto[]>([]);
  const [q, setQ] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<ClientDto | null | 'new'>(null);

  const load = () => {
    const qs = q.trim() ? `?q=${encodeURIComponent(q.trim())}` : '';
    api<ClientDto[]>(`/clients${qs}`).then(setRows).catch((e) => setError(e instanceof ApiError ? e.message : 'Failed to load clients.'));
  };

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  return (
    <Stack spacing={2}>
      <Stack sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 1 }} direction="row" spacing={2}>
        <Typography variant="h5" sx={{ fontWeight: 600, flexGrow: 1 }}>Clients</Typography>
        <TextField size="small" placeholder="Search code or name" value={q} onChange={(e) => setQ(e.target.value)} />
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => setEditing('new')}>New client</Button>
      </Stack>
      {error && <Alert severity="error">{error}</Alert>}
      <Paper variant="outlined" sx={{ overflowX: 'auto' }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Code</TableCell>
              <TableCell>Business name</TableCell>
              <TableCell>Proprietor</TableCell>
              <TableCell>Mobile</TableCell>
              <TableCell>State</TableCell>
              <TableCell>Registered</TableCell>
              <TableCell>Status</TableCell>
              <TableCell align="right" />
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.length === 0 && <TableRow><TableCell colSpan={8} align="center">No clients found.</TableCell></TableRow>}
            {rows.map((c) => (
              <TableRow key={c.id} hover>
                <TableCell>{c.clientCode}</TableCell>
                <TableCell>{c.businessName}</TableCell>
                <TableCell>{c.proprietorName}</TableCell>
                <TableCell>{c.mobile}</TableCell>
                <TableCell>{c.state}</TableCell>
                <TableCell>{formatDate(c.registrationDate)}</TableCell>
                <TableCell><StatusChip status={c.status} /></TableCell>
                <TableCell align="right">
                  <Button size="small" startIcon={<EditIcon />} onClick={() => setEditing(c)}>Edit</Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Paper>
      {editing && (
        <ClientForm
          initial={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); load(); }}
        />
      )}
    </Stack>
  );
}
