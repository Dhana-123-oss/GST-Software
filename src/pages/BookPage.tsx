import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link as RouterLink, useParams } from 'react-router-dom';
import {
  Alert, Autocomplete, Button, Card, CardContent, Checkbox, Chip, Dialog, DialogActions, DialogContent,
  DialogTitle, FormControl, Grid, IconButton, Link, MenuItem, Paper, Select, Stack, Table, TableBody,
  TableCell, TableContainer, TableHead, TableRow, TextField, ToggleButton, ToggleButtonGroup, Tooltip, Typography,
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import AddIcon from '@mui/icons-material/Add';
import SaveIcon from '@mui/icons-material/Save';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import { api, ApiError, download, upload } from '../api/http';
import type {
  BookDetailDto, BooksMonthDto, InvoiceDto, InvoiceStatus, InvoiceType, PartySuggestion, RegistrationDto,
  SaveInvoicesResult, SupplyType, InvoiceRow, ImportInvoicesResult,
} from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { formatMoney, monthLabel } from '../utils/format';
import { GST_RATES, previewTax } from '../utils/gst';
import StatusChip from '../components/StatusChip';

/** An editable grid line. Existing invoices carry id/version; new lines have isNew. */
interface Line {
  key: string;
  id?: string;
  version?: number;
  status?: InvoiceStatus;
  verifiedBy?: string | null;
  invoiceType: InvoiceType;
  partyName: string;
  partyGstin: string;
  invoiceNumber: string;
  invoiceDate: string;
  supplyType: SupplyType;
  gstRate: number;
  taxable: string;
  dirty: boolean;
  isNew: boolean;
}

const errorText = (e: unknown) => (e instanceof ApiError ? e.message : 'Something went wrong. Please try again.');

function toLine(inv: InvoiceDto): Line {
  return {
    key: inv.id,
    id: inv.id,
    version: inv.version,
    status: inv.status,
    verifiedBy: inv.verifiedBy,
    invoiceType: inv.invoiceType,
    partyName: inv.partyName,
    partyGstin: inv.partyGstin ?? '',
    invoiceNumber: inv.invoiceNumber,
    invoiceDate: inv.invoiceDate,
    supplyType: inv.supplyType,
    gstRate: inv.gstRate,
    taxable: String(inv.taxableValue),
    dirty: false,
    isNew: false,
  };
}

function newLine(type: InvoiceType, book: BooksMonthDto): Line {
  const mm = String(book.month).padStart(2, '0');
  return {
    key: `new-${crypto.randomUUID()}`,
    invoiceType: type,
    partyName: '',
    partyGstin: '',
    invoiceNumber: '',
    invoiceDate: `${book.year}-${mm}-01`,
    supplyType: 'Intra',
    gstRate: 18,
    taxable: '',
    dirty: true,
    isNew: true,
    status: 'Draft',
  };
}

const hasContent = (l: Line) =>
  l.partyName.trim() !== '' || l.partyGstin.trim() !== '' || l.invoiceNumber.trim() !== '' || Number(l.taxable) > 0;

const needsSave = (l: Line) => (l.isNew ? hasContent(l) : l.dirty);

function toRequest(l: Line): InvoiceRow {
  return {
    id: l.id,
    version: l.version,
    invoiceType: l.invoiceType,
    partyName: l.partyName.trim(),
    partyGstin: l.partyGstin.trim().toUpperCase() || null,
    invoiceNumber: l.invoiceNumber.trim(),
    invoiceDate: l.invoiceDate,
    supplyType: l.supplyType,
    gstRate: l.gstRate,
    taxableValue: Number(l.taxable) || 0,
  };
}

/** A row returned by the Excel import, shown as an unsaved grid line. */
function toImportedLine(r: InvoiceRow): Line {
  return {
    key: `new-${crypto.randomUUID()}`,
    invoiceType: r.invoiceType,
    partyName: r.partyName,
    partyGstin: r.partyGstin ?? '',
    invoiceNumber: r.invoiceNumber,
    invoiceDate: r.invoiceDate,
    supplyType: r.supplyType,
    gstRate: r.gstRate,
    taxable: String(r.taxableValue),
    dirty: true,
    isNew: true,
    status: 'Draft',
  };
}

function PartyInput({ registrationId, line, onChange, onPick }: {
  registrationId: string;
  line: Line;
  onChange: (patch: Partial<Line>) => void;
  onPick: (p: PartySuggestion) => void;
}) {
  const [options, setOptions] = useState<PartySuggestion[]>([]);

  useEffect(() => {
    const t = setTimeout(() => {
      const q = encodeURIComponent(line.partyName.trim());
      api<PartySuggestion[]>(`/registrations/${registrationId}/parties?q=${q}`)
        .then(setOptions)
        .catch(() => setOptions([]));
    }, 250);
    return () => clearTimeout(t);
  }, [registrationId, line.partyName]);

  return (
    <Autocomplete<PartySuggestion | string, false, false, true>
      freeSolo
      size="small"
      sx={{ minWidth: 200 }}
      options={options}
      filterOptions={(x) => x}
      getOptionLabel={(o) => (typeof o === 'string' ? o : o.partyName)}
      renderOption={(props, o) => {
        const label = typeof o === 'string' ? o : o.partyName;
        const gstin = typeof o === 'string' ? null : o.partyGstin;
        return (
          <li {...props} key={`${label}|${gstin ?? ''}`}>
            {label} {gstin ? `(${gstin})` : ''}
          </li>
        );
      }}
      inputValue={line.partyName}
      onInputChange={(_, v, reason) => {
        if (reason !== 'reset') onChange({ partyName: v, dirty: true });
      }}
      onChange={(_, v) => {
        if (v && typeof v !== 'string') onPick(v);
      }}
      renderInput={(params) => <TextField {...params} placeholder="Party name" />}
    />
  );
}

export default function BookPage() {
  const { id = '' } = useParams();
  const { hasRole } = useAuth();
  const canEnter = hasRole('Admin', 'Staff');
  const canAudit = hasRole('Auditor');
  const canExport = hasRole('Admin', 'Auditor');

  const [book, setBook] = useState<BooksMonthDto | null>(null);
  const [reg, setReg] = useState<RegistrationDto | null>(null);
  const [lines, setLines] = useState<Line[]>([]);
  const [filter, setFilter] = useState<'All' | InvoiceType>('All');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [rowErrors, setRowErrors] = useState<Record<string, string[]>>({});
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [reopenOpen, setReopenOpen] = useState(false);
  const [reopenReason, setReopenReason] = useState('');
  const fileInput = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    const detail = await api<BookDetailDto>(`/books/${id}`);
    setBook(detail.book);
    setLines(detail.invoices.map(toLine));
    setSelected(new Set());
    setRowErrors({});
    const r = await api<RegistrationDto>(`/registrations/${detail.book.registrationId}`);
    setReg(r);
  }, [id]);

  useEffect(() => {
    load().catch((e) => setError(errorText(e)));
  }, [load]);

  const hasUnsaved = lines.some(needsSave);
  const locked = book?.status === 'Locked';
  const canEdit = canEnter && !locked;

  const visible = useMemo(() => lines.filter((l) => filter === 'All' || l.invoiceType === filter), [lines, filter]);

  const updateLine = (key: string, patch: Partial<Line>) => {
    setLines((prev) => prev.map((l) => (l.key === key ? { ...l, ...patch, dirty: l.isNew ? l.dirty : true } : l)));
  };

  const addRow = () => {
    if (!book) return;
    setLines((p) => [...p, newLine(filter === 'Sales' ? 'Sales' : 'Purchase', book)]);
  };

  // Alt+N adds a row while the grid is editable (Ctrl+N is reserved by the browser).
  useEffect(() => {
    if (!canEdit || busy) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey && !e.ctrlKey && !e.metaKey && (e.code === 'KeyN' || e.key.toLowerCase() === 'n')) {
        e.preventDefault();
        addRow();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // Parse the Excel file on the server; returned rows become unsaved lines to review before Save.
  const importExcel = async (file: File) => {
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      const res = await upload<ImportInvoicesResult>(`/books/${id}/import`, file);
      setLines((prev) => [...prev, ...res.rows.map(toImportedLine)]);
      setInfo(`${res.rows.length} row(s) imported from ${file.name}. Review them, then click Save.`);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
      if (fileInput.current) fileInput.current.value = '';
    }
  };

  // Run a server action, then refresh the whole book from the server.
  const run = async (action: () => Promise<unknown>, success: string) => {
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      await action();
      await load();
      setInfo(success);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    const toSend = lines.filter(needsSave);
    if (toSend.length === 0) return;
    setBusy(true);
    setError(null);
    setInfo(null);
    setRowErrors({});
    try {
      const res = await api<SaveInvoicesResult>(`/books/${id}/invoices`, 'POST', { rows: toSend.map(toRequest) });
      await load();
      setInfo(`Saved: ${res.created} added, ${res.updated} updated${res.unchanged ? `, ${res.unchanged} unchanged` : ''}.`);
    } catch (e) {
      if (e instanceof ApiError && e.rowErrors?.length) {
        const map: Record<string, string[]> = {};
        for (const re of e.rowErrors) {
          const l = toSend[re.index];
          if (l) map[l.key] = re.errors;
        }
        setRowErrors(map);
      }
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const deleteLine = (l: Line) => {
    if (l.isNew) {
      setLines((prev) => prev.filter((x) => x.key !== l.key));
      return;
    }
    if (!window.confirm(`Delete invoice ${l.invoiceNumber}?`)) return;
    run(() => api(`/invoices/${l.id}?version=${l.version}`, 'DELETE'), 'Invoice deleted.');
  };

  const toggleSelected = (key: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const verify = (ids: string[]) =>
    run(() => api(`/books/${id}/verify`, 'POST', { ids }), `${ids.length} invoice(s) verified.`);

  const draftLines = lines.filter((l) => !l.isNew && l.status === 'Draft');
  const selectedDraftIds = draftLines.filter((l) => selected.has(l.key)).map((l) => l.id!);

  const reopen = async () => {
    setBusy(true);
    setError(null);
    try {
      await api(`/books/${id}/reopen`, 'POST', { reason: reopenReason });
      setReopenOpen(false);
      setReopenReason('');
      await load();
      setInfo('Books reopened.');
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  if (!book) {
    return error ? <Alert severity="error">{error}</Alert> : <Typography>Loading…</Typography>;
  }

  const monthTitle = monthLabel(book.year, book.month);
  const preview = (l: Line) => previewTax(Number(l.taxable), l.gstRate, l.supplyType);
  const showSelect = canAudit && !locked;

  return (
    <Stack spacing={2}>
      <Stack sx={{ flexWrap: 'wrap', alignItems: 'center' }} direction="row" spacing={1}>
        <Link component={RouterLink} to="/registrations">Registrations</Link>
        <Typography>/</Typography>
        {reg && <Link component={RouterLink} to={`/registrations/${reg.id}`}>{reg.legalName}</Link>}
        <Typography>/</Typography>
        <Typography>{monthTitle}</Typography>
      </Stack>

      <Stack sx={{ flexWrap: 'wrap', alignItems: 'center' }} direction="row" spacing={2}>
        <Typography variant="h5" sx={{ fontWeight: 600, flexGrow: 1 }}>
          {reg?.legalName} — {monthTitle}
        </Typography>
        <StatusChip status={book.status} />
        <Chip size="small" variant="outlined" label={`FY ${book.financialYear}`} />
        {reg && <Chip size="small" variant="outlined" label={reg.gstin} />}
      </Stack>

      {error && <Alert severity="error" onClose={() => setError(null)}>{error}</Alert>}
      {info && <Alert severity="success" onClose={() => setInfo(null)}>{info}</Alert>}
      {locked && <Alert severity="info">This books month is locked. Only an Auditor can reopen it.</Alert>}
      {book.reopenReason && <Alert severity="warning">Last reopen reason: {book.reopenReason}</Alert>}
      {hasUnsaved && <Alert severity="warning">You have unsaved changes.</Alert>}

      <Grid container spacing={2}>
        {[
          { label: 'Purchase taxable', value: book.purchaseTaxable },
          { label: 'Purchase GST', value: book.purchaseGst },
          { label: 'Sales taxable', value: book.salesTaxable },
          { label: 'Sales GST', value: book.salesGst },
        ].map((c) => (
          <Grid key={c.label} size={{ xs: 6, md: 3 }}>
            <Card><CardContent>
              <Typography variant="body2" color="text.secondary">{c.label}</Typography>
              <Typography variant="h6">{formatMoney(c.value)}</Typography>
            </CardContent></Card>
          </Grid>
        ))}
      </Grid>

      <Stack sx={{ flexWrap: 'wrap', alignItems: 'center' }} direction="row" spacing={1}>
        <ToggleButtonGroup size="small" exclusive value={filter} onChange={(_, v) => v && setFilter(v)}>
          <ToggleButton value="All">All</ToggleButton>
          <ToggleButton value="Purchase">Purchase</ToggleButton>
          <ToggleButton value="Sales">Sales</ToggleButton>
        </ToggleButtonGroup>
        <Typography variant="body2" color="text.secondary" sx={{ flexGrow: 1 }}>
          {book.draftCount} draft · {book.verifiedCount} verified
        </Typography>

        {canEdit && (
          <>
            <Tooltip title="Add a new row (Alt+N)">
              <span>
                <Button startIcon={<AddIcon />} disabled={busy} onClick={addRow}>Add row</Button>
              </span>
            </Tooltip>
            <Button startIcon={<UploadFileIcon />} disabled={busy} onClick={() => fileInput.current?.click()}>
              Import Excel
            </Button>
            <input
              ref={fileInput}
              type="file"
              accept=".xlsx"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) importExcel(f);
              }}
            />
            <Button variant="contained" startIcon={<SaveIcon />} disabled={busy || !hasUnsaved} onClick={save}>
              Save
            </Button>
            {book.status === 'Open' && (
              <Button disabled={busy || hasUnsaved} onClick={() => run(() => api(`/books/${id}/submit-review`, 'POST'), 'Submitted for review.')}>
                Submit for review
              </Button>
            )}
          </>
        )}

        {canAudit && !locked && (
          <>
            <Button disabled={busy || hasUnsaved || selectedDraftIds.length === 0} onClick={() => verify(selectedDraftIds)}>
              Verify selected ({selectedDraftIds.length})
            </Button>
            <Button disabled={busy || hasUnsaved || draftLines.length === 0} onClick={() => verify(draftLines.map((l) => l.id!))}>
              Verify all drafts
            </Button>
            <Button color="success" variant="contained" disabled={busy || hasUnsaved || book.draftCount > 0}
              onClick={() => run(() => api(`/books/${id}/lock`, 'POST'), 'Books locked.')}>
              Lock books
            </Button>
          </>
        )}
        {canAudit && locked && (
          <Button color="warning" variant="contained" disabled={busy} onClick={() => setReopenOpen(true)}>
            Reopen books
          </Button>
        )}
        {canExport && (
          <Button startIcon={<FileDownloadIcon />} disabled={busy || hasUnsaved}
            onClick={() => download(`/books/${id}/export`, `Books-${book.year}-${book.month}.xlsx`).catch((e) => setError(errorText(e)))}>
            Export Excel
          </Button>
        )}
      </Stack>

      <TableContainer
        component={Paper}
        variant="outlined"
        sx={{ maxHeight: '65vh' }}
        onKeyDown={(e) => {
          // Enter in a grid text input saves pending rows (skipped while a dropdown is open or a select/button is focused).
          const t = e.target as HTMLInputElement;
          if (e.key !== 'Enter' || e.defaultPrevented || e.shiftKey || e.ctrlKey || e.altKey || e.metaKey) return;
          if (t.tagName !== 'INPUT' || t.type === 'checkbox' || t.getAttribute('aria-expanded') === 'true') return;
          if (!canEdit || busy || !hasUnsaved) return;
          e.preventDefault();
          void save();
        }}
      >
        <Table size="small" stickyHeader sx={{ minWidth: 1500 }}>
          <TableHead>
            <TableRow>
              {showSelect && <TableCell padding="checkbox" />}
              <TableCell>#</TableCell>
              <TableCell>Type</TableCell>
              <TableCell>Party name</TableCell>
              <TableCell>Party GSTIN</TableCell>
              <TableCell>Invoice no.</TableCell>
              <TableCell>Date</TableCell>
              <TableCell>Supply</TableCell>
              <TableCell>Rate</TableCell>
              <TableCell align="right">Taxable</TableCell>
              <TableCell align="right">CGST</TableCell>
              <TableCell align="right">SGST</TableCell>
              <TableCell align="right">IGST</TableCell>
              <TableCell align="right">Total</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Issues</TableCell>
              <TableCell />
            </TableRow>
          </TableHead>
          <TableBody>
            {visible.length === 0 && (
              <TableRow>
                <TableCell colSpan={showSelect ? 16 : 15} align="center">
                  {canEdit ? 'No invoices yet. Use "Add row" or "Import Excel" to start entering.' : 'No invoices.'}
                </TableCell>
              </TableRow>
            )}
            {visible.map((l, idx) => {
              const t = preview(l);
              const errs = rowErrors[l.key];
              const cellSx = { verticalAlign: 'top', py: 0.5 };
              const editable = canEdit;
              return (
                <TableRow key={l.key} hover selected={selected.has(l.key)} sx={errs ? { bgcolor: 'error.light' } : undefined}>
                  {showSelect && (
                    <TableCell padding="checkbox" sx={cellSx}>
                      {l.status === 'Draft' && !l.isNew && (
                        <Checkbox size="small" checked={selected.has(l.key)} onChange={() => toggleSelected(l.key)} />
                      )}
                    </TableCell>
                  )}
                  <TableCell sx={cellSx}>{idx + 1}</TableCell>
                  <TableCell sx={cellSx}>
                    {editable ? (
                      <Select size="small" value={l.invoiceType} onChange={(e) => updateLine(l.key, { invoiceType: e.target.value as InvoiceType })}>
                        <MenuItem value="Purchase">Purchase</MenuItem>
                        <MenuItem value="Sales">Sales</MenuItem>
                      </Select>
                    ) : l.invoiceType}
                  </TableCell>
                  <TableCell sx={cellSx}>
                    {editable && l.invoiceType === 'Purchase' ? (
                      <PartyInput registrationId={book.registrationId} line={l} onChange={(p) => updateLine(l.key, p)}
                        onPick={(p) => updateLine(l.key, { partyName: p.partyName, partyGstin: p.partyGstin ?? l.partyGstin, dirty: true })} />
                    ) : editable ? (
                      <TextField size="small" value={l.partyName} sx={{ minWidth: 200 }}
                        onChange={(e) => updateLine(l.key, { partyName: e.target.value })} />
                    ) : l.partyName}
                  </TableCell>
                  <TableCell sx={cellSx}>
                    {editable ? (
                      <TextField size="small" value={l.partyGstin} slotProps={{ htmlInput: { maxLength: 15 } }} sx={{ width: 160 }}
                        onChange={(e) => updateLine(l.key, { partyGstin: e.target.value.toUpperCase() })} />
                    ) : l.partyGstin}
                  </TableCell>
                  <TableCell sx={cellSx}>
                    {editable ? (
                      <TextField size="small" value={l.invoiceNumber} sx={{ width: 140 }}
                        onChange={(e) => updateLine(l.key, { invoiceNumber: e.target.value })} />
                    ) : l.invoiceNumber}
                  </TableCell>
                  <TableCell sx={cellSx}>
                    {editable ? (
                      <TextField size="small" type="date" value={l.invoiceDate} sx={{ width: 150 }}
                        onChange={(e) => updateLine(l.key, { invoiceDate: e.target.value })} />
                    ) : l.invoiceDate}
                  </TableCell>
                  <TableCell sx={cellSx}>
                    {editable ? (
                      <Select size="small" value={l.supplyType} onChange={(e) => updateLine(l.key, { supplyType: e.target.value as SupplyType })}>
                        <MenuItem value="Intra">Intra</MenuItem>
                        <MenuItem value="Inter">Inter</MenuItem>
                      </Select>
                    ) : l.supplyType}
                  </TableCell>
                  <TableCell sx={cellSx}>
                    {editable ? (
                      <Select size="small" value={l.gstRate} onChange={(e) => updateLine(l.key, { gstRate: Number(e.target.value) })}>
                        {GST_RATES.map((r) => <MenuItem key={r} value={r}>{r}%</MenuItem>)}
                      </Select>
                    ) : `${l.gstRate}%`}
                  </TableCell>
                  <TableCell sx={cellSx} align="right">
                    {editable ? (
                      <TextField size="small" value={l.taxable} slotProps={{ htmlInput: { inputMode: 'decimal', style: { textAlign: 'right' } } }} sx={{ width: 130 }}
                        onChange={(e) => updateLine(l.key, { taxable: e.target.value.replace(/[^0-9.]/g, '') })} />
                    ) : formatMoney(Number(l.taxable))}
                  </TableCell>
                  <TableCell sx={cellSx} align="right">{formatMoney(t.cgst)}</TableCell>
                  <TableCell sx={cellSx} align="right">{formatMoney(t.sgst)}</TableCell>
                  <TableCell sx={cellSx} align="right">{formatMoney(t.igst)}</TableCell>
                  <TableCell sx={cellSx} align="right">{formatMoney(t.total)}</TableCell>
                  <TableCell sx={cellSx}>
                    {l.status && <StatusChip status={l.status} />}
                    {l.status === 'Verified' && l.verifiedBy && (
                      <Typography sx={{ display: 'block' }} variant="caption" color="text.secondary">by {l.verifiedBy}</Typography>
                    )}
                  </TableCell>
                  <TableCell sx={{ ...cellSx, color: 'error.dark', maxWidth: 260 }}>
                    {errs?.map((m) => <div key={m}>{m}</div>)}
                  </TableCell>
                  <TableCell sx={cellSx}>
                    {canEdit && (l.isNew || l.status === 'Draft' || l.status === 'Verified') && (
                      <Tooltip title={l.status === 'Verified' ? 'Verified invoices cannot be deleted' : 'Delete'}>
                        <span>
                          <IconButton size="small" disabled={busy || (!l.isNew && l.status !== 'Draft')} onClick={() => deleteLine(l)}>
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </span>
                      </Tooltip>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={reopenOpen} onClose={() => setReopenOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle>Reopen books</DialogTitle>
        <DialogContent>
          <FormControl fullWidth sx={{ mt: 1 }}>
            <TextField label="Reason" required multiline minRows={3} value={reopenReason}
              onChange={(e) => setReopenReason(e.target.value)} slotProps={{ htmlInput: { maxLength: 500 } }} />
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setReopenOpen(false)}>Cancel</Button>
          <Button variant="contained" color="warning" disabled={busy || !reopenReason.trim()} onClick={reopen}>Reopen</Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
