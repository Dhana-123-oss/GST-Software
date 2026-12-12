import { useEffect, useState, type FormEvent } from 'react';
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom';
import {
  Alert, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, FormControl, Grid, InputLabel,
  Link, MenuItem, Paper, Select, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography,
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import { api, ApiError } from '../api/http';
import type {
  BooksMonthDto, FilingFrequency, RegistrationDto, RegistrationRequest, RegistrationType,
} from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { MONTHS, formatMoney, monthLabel } from '../utils/format';
import StatusChip from '../components/StatusChip';

const errorText = (e: unknown) => (e instanceof ApiError ? e.message : 'Something went wrong. Please try again.');

function EditRegistrationDialog({ reg, onClose, onSaved }: {
  reg: RegistrationDto; onClose: () => void; onSaved: () => void;
}) {
  const [form, setForm] = useState<RegistrationRequest>({
    clientId: reg.clientId,
    gstin: reg.gstin,
    legalName: reg.legalName,
    registrationType: reg.registrationType,
    filingFrequency: reg.filingFrequency,
    isActive: reg.isActive,
  });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api(`/registrations/${reg.id}`, 'PUT', {
        ...form,
        gstin: form.gstin.trim().toUpperCase(),
        legalName: form.legalName.trim(),
      });
      onSaved();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm">
      <form onSubmit={submit}>
        <DialogTitle>Edit registration</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {error && <Alert severity="error">{error}</Alert>}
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
                  <InputLabel id="edit-type">Registration type</InputLabel>
                  <Select labelId="edit-type" label="Registration type" value={form.registrationType}
                    onChange={(e) => setForm({ ...form, registrationType: e.target.value as RegistrationType })}>
                    <MenuItem value="Regular">Regular</MenuItem>
                    <MenuItem value="Composition">Composition</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <FormControl fullWidth>
                  <InputLabel id="edit-freq">Filing frequency</InputLabel>
                  <Select labelId="edit-freq" label="Filing frequency" value={form.filingFrequency}
                    onChange={(e) => setForm({ ...form, filingFrequency: e.target.value as FilingFrequency })}>
                    <MenuItem value="Monthly">Monthly</MenuItem>
                    <MenuItem value="Quarterly">Quarterly</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12 }}>
                <FormControl fullWidth>
                  <InputLabel id="edit-active">Active</InputLabel>
                  <Select labelId="edit-active" label="Active" value={form.isActive ? 'yes' : 'no'}
                    onChange={(e) => setForm({ ...form, isActive: e.target.value === 'yes' })}>
                    <MenuItem value="yes">Yes</MenuItem>
                    <MenuItem value="no">No</MenuItem>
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

export default function RegistrationPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { hasRole } = useAuth();
  const canEdit = hasRole('Admin', 'Auditor');
  const canOpen = hasRole('Admin', 'Staff');

  const now = new Date();
  const [reg, setReg] = useState<RegistrationDto | null>(null);
  const [books, setBooks] = useState<BooksMonthDto[]>([]);
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const [r, b] = await Promise.all([
      api<RegistrationDto>(`/registrations/${id}`),
      api<BooksMonthDto[]>(`/registrations/${id}/books`),
    ]);
    setReg(r);
    setBooks(b);
  };

  useEffect(() => {
    load().catch((e) => setError(errorText(e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const openMonth = async () => {
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      const book = await api<BooksMonthDto>('/books/open', 'POST', { registrationId: id, year, month });
      navigate(`/books/${book.id}`);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  if (!reg) {
    return error ? <Alert severity="error">{error}</Alert> : <Typography>Loading…</Typography>;
  }

  const years = [now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1];

  return (
    <Stack spacing={2}>
      <Stack sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 1 }} direction="row" spacing={1}>
        <Link component={RouterLink} to="/registrations">Registrations</Link>
        <Typography>/</Typography>
        <Typography>{reg.legalName}</Typography>
      </Stack>

      <Stack sx={{ flexWrap: 'wrap', alignItems: 'center' }} direction="row" spacing={2}>
        <Typography variant="h5" sx={{ fontWeight: 600, flexGrow: 1 }}>{reg.legalName}</Typography>
        {canEdit && (
          <Button startIcon={<EditIcon />} onClick={() => setEditing(true)}>Edit</Button>
        )}
      </Stack>

      {error && <Alert severity="error" onClose={() => setError(null)}>{error}</Alert>}
      {info && <Alert severity="success" onClose={() => setInfo(null)}>{info}</Alert>}

      <Paper variant="outlined" sx={{ p: 2 }}>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 4 }}>
            <Typography variant="body2" color="text.secondary">Client</Typography>
            <Typography>{reg.clientCode} — {reg.clientName}</Typography>
          </Grid>
          <Grid size={{ xs: 12, md: 4 }}>
            <Typography variant="body2" color="text.secondary">GSTIN</Typography>
            <Typography>{reg.gstin}</Typography>
          </Grid>
          <Grid size={{ xs: 12, md: 4 }}>
            <Typography variant="body2" color="text.secondary">State code</Typography>
            <Typography>{reg.stateCode}</Typography>
          </Grid>
          <Grid size={{ xs: 12, md: 4 }}>
            <Typography variant="body2" color="text.secondary">Type / filing</Typography>
            <Typography>{reg.registrationType} · {reg.filingFrequency}</Typography>
          </Grid>
          <Grid size={{ xs: 12, md: 4 }}>
            <Typography variant="body2" color="text.secondary">Active</Typography>
            <Chip size="small" variant="outlined" color={reg.isActive ? 'success' : 'default'} label={reg.isActive ? 'Yes' : 'No'} />
          </Grid>
        </Grid>
      </Paper>

      {canOpen && (
        <Paper variant="outlined" sx={{ p: 2 }}>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ alignItems: { md: 'center' } }}>
            <Typography sx={{ fontWeight: 600, flexGrow: 1 }}>Open a books month</Typography>
            <FormControl size="small" sx={{ minWidth: 160 }}>
              <InputLabel id="open-month">Month</InputLabel>
              <Select labelId="open-month" label="Month" value={month} onChange={(e) => setMonth(Number(e.target.value))}>
                {MONTHS.map((m, i) => <MenuItem key={m} value={i + 1}>{m}</MenuItem>)}
              </Select>
            </FormControl>
            <FormControl size="small" sx={{ minWidth: 120 }}>
              <InputLabel id="open-year">Year</InputLabel>
              <Select labelId="open-year" label="Year" value={year} onChange={(e) => setYear(Number(e.target.value))}>
                {years.map((y) => <MenuItem key={y} value={y}>{y}</MenuItem>)}
              </Select>
            </FormControl>
            <Button variant="contained" disabled={busy} onClick={openMonth}>Open / continue</Button>
          </Stack>
        </Paper>
      )}

      <Paper variant="outlined" sx={{ overflowX: 'auto' }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Month</TableCell>
              <TableCell>FY</TableCell>
              <TableCell>Status</TableCell>
              <TableCell align="right">Drafts</TableCell>
              <TableCell align="right">Verified</TableCell>
              <TableCell align="right">Purchase GST</TableCell>
              <TableCell align="right">Sales GST</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {books.length === 0 && (
              <TableRow><TableCell colSpan={7} align="center">No books opened yet.</TableCell></TableRow>
            )}
            {books.map((b) => (
              <TableRow key={b.id} hover sx={{ cursor: 'pointer' }} onClick={() => navigate(`/books/${b.id}`)}>
                <TableCell>
                  <Link component={RouterLink} to={`/books/${b.id}`} onClick={(e) => e.stopPropagation()}>
                    {monthLabel(b.year, b.month)}
                  </Link>
                </TableCell>
                <TableCell>{b.financialYear}</TableCell>
                <TableCell><StatusChip status={b.status} /></TableCell>
                <TableCell align="right">{b.draftCount}</TableCell>
                <TableCell align="right">{b.verifiedCount}</TableCell>
                <TableCell align="right">{formatMoney(b.purchaseGst)}</TableCell>
                <TableCell align="right">{formatMoney(b.salesGst)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Paper>

      {editing && (
        <EditRegistrationDialog
          reg={reg}
          onClose={() => setEditing(false)}
          onSaved={() => {
            setEditing(false);
            setInfo('Registration updated.');
            load().catch((e) => setError(errorText(e)));
          }}
        />
      )}
    </Stack>
  );
}
