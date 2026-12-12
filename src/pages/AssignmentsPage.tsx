import { useEffect, useState } from 'react';
import {
  Alert, Button, Checkbox, FormControl, FormControlLabel, FormGroup, InputLabel, MenuItem, Paper, Select, Stack,
  Typography,
} from '@mui/material';
import { api, ApiError } from '../api/http';
import type { UserDto } from '../api/types';

interface RegistrationOption {
  id: string;
  gstin: string;
  legalName: string;
  clientName: string;
}

const errorText = (e: unknown) => (e instanceof ApiError ? e.message : 'Something went wrong. Please try again.');

export default function AssignmentsPage() {
  const [staff, setStaff] = useState<UserDto[]>([]);
  const [options, setOptions] = useState<RegistrationOption[]>([]);
  const [userId, setUserId] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([api<UserDto[]>('/users'), api<RegistrationOption[]>('/users/registration-options')])
      .then(([users, opts]) => {
        setStaff(users.filter((u) => u.isActive && u.roles.includes('Staff')));
        setOptions(opts);
      })
      .catch((e) => setError(errorText(e)));
  }, []);

  useEffect(() => {
    setInfo(null);
    setError(null);
    if (!userId) {
      setSelected(new Set());
      return;
    }
    setLoading(true);
    api<string[]>(`/users/${userId}/assignments`)
      .then((ids) => setSelected(new Set(ids)))
      .catch((e) => setError(errorText(e)))
      .finally(() => setLoading(false));
  }, [userId]);

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const save = async () => {
    setSaving(true);
    setError(null);
    setInfo(null);
    try {
      await api(`/users/${userId}/assignments`, 'PUT', { registrationIds: [...selected] });
      setInfo('Assignments saved.');
    } catch (e) {
      setError(errorText(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Stack spacing={2}>
      <Typography variant="h5" sx={{ fontWeight: 600 }}>Assignments</Typography>
      <Paper variant="outlined" sx={{ p: 2 }}>
        <Stack spacing={2}>
          <Typography variant="body2" color="text.secondary">
            Staff users can only see and enter books for their assigned registrations.
            Admin and Auditors see all registrations and do not need assignments.
          </Typography>
          {error && <Alert severity="error" onClose={() => setError(null)}>{error}</Alert>}
          {info && <Alert severity="success" onClose={() => setInfo(null)}>{info}</Alert>}
          <FormControl fullWidth sx={{ maxWidth: 420 }}>
            <InputLabel id="assign-user">Staff user</InputLabel>
            <Select labelId="assign-user" label="Staff user" value={userId} onChange={(e) => setUserId(e.target.value)}>
              {staff.map((u) => (
                <MenuItem key={u.id} value={u.id}>{u.userName} — {u.fullName}</MenuItem>
              ))}
            </Select>
          </FormControl>

          {userId && loading && <Typography>Loading...</Typography>}
          {userId && !loading && options.length === 0 && <Typography>No registrations exist yet.</Typography>}
          {userId && !loading && options.length > 0 && (
            <FormGroup>
              {options.map((o) => (
                <FormControlLabel key={o.id}
                  control={<Checkbox checked={selected.has(o.id)} onChange={() => toggle(o.id)} />}
                  label={`${o.clientName} — ${o.legalName} (${o.gstin})`} />
              ))}
            </FormGroup>
          )}

          {userId && (
            <Stack direction="row" sx={{ justifyContent: 'flex-end' }}>
              <Button variant="contained" onClick={save} disabled={loading || saving}>Save</Button>
            </Stack>
          )}
        </Stack>
      </Paper>
    </Stack>
  );
}
