import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import {
  Alert, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, FormControl, IconButton, InputLabel, MenuItem, Paper, Select, Stack, Table, TableBody, TableCell, TableHead,
  TableRow, TextField, Tooltip, Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import KeyIcon from '@mui/icons-material/VpnKey';
import { api, ApiError } from '../api/http';
import type { Role, UserDto } from '../api/types';

const ROLES: Role[] = ['Admin', 'Auditor', 'Staff'];

const errorText = (e: unknown) => (e instanceof ApiError ? e.message : 'Something went wrong. Please try again.');

/** Shared dialog shell: runs the submit, shows errors, and closes on success. */
function FormDialog({ title, submitLabel, onClose, onSubmit, children, disabled }: {
  title: string;
  submitLabel: string;
  onClose: () => void;
  onSubmit: () => Promise<void>;
  children: ReactNode;
  disabled?: boolean;
}) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await onSubmit();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm">
      <form onSubmit={submit}>
        <DialogTitle>{title}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {error && <Alert severity="error">{error}</Alert>}
            {children}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={busy || disabled}>{submitLabel}</Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

function RoleSelect({ value, onChange }: { value: Role; onChange: (r: Role) => void }) {
  return (
    <FormControl fullWidth>
      <InputLabel id="user-role">Role</InputLabel>
      <Select labelId="user-role" label="Role" value={value} onChange={(e) => onChange(e.target.value as Role)}>
        {ROLES.map((r) => <MenuItem key={r} value={r}>{r}</MenuItem>)}
      </Select>
    </FormControl>
  );
}

export default function UsersPage() {
  const [users, setUsers] = useState<UserDto[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<UserDto | null>(null);
  const [resetting, setResetting] = useState<UserDto | null>(null);

  const load = () =>
    api<UserDto[]>('/users')
      .then(setUsers)
      .catch((e) => setError(errorText(e)));

  useEffect(() => {
    load();
  }, []);

  const done = (message: string) => {
    setInfo(message);
    setCreating(false);
    setEditing(null);
    setResetting(null);
    load();
  };

  return (
    <Stack spacing={2}>
      <Stack sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 1 }} direction="row" spacing={2}>
        <Typography variant="h5" sx={{ fontWeight: 600, flexGrow: 1 }}>Users</Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => setCreating(true)}>New user</Button>
      </Stack>
      {error && <Alert severity="error" onClose={() => setError(null)}>{error}</Alert>}
      {info && <Alert severity="success" onClose={() => setInfo(null)}>{info}</Alert>}

      <Paper variant="outlined" sx={{ overflowX: 'auto' }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>User name</TableCell>
              <TableCell>Full name</TableCell>
              <TableCell>Role</TableCell>
              <TableCell>Active</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {users.length === 0 && (
              <TableRow><TableCell colSpan={5} align="center">No users.</TableCell></TableRow>
            )}
            {users.map((u) => (
              <TableRow key={u.id} hover>
                <TableCell>{u.userName}</TableCell>
                <TableCell>{u.fullName}</TableCell>
                <TableCell>{u.roles.map((r) => <Chip key={r} size="small" variant="outlined" label={r} sx={{ mr: 0.5 }} />)}</TableCell>
                <TableCell>
                  <Chip size="small" variant="outlined" color={u.isActive ? 'success' : 'default'} label={u.isActive ? 'Yes' : 'No'} />
                </TableCell>
                <TableCell align="right">
                  <Tooltip title="Edit">
                    <IconButton size="small" onClick={() => setEditing(u)}><EditIcon fontSize="small" /></IconButton>
                  </Tooltip>
                  <Tooltip title="Reset password">
                    <IconButton size="small" onClick={() => setResetting(u)}><KeyIcon fontSize="small" /></IconButton>
                  </Tooltip>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Paper>

      {creating && (
        <CreateUserDialog onClose={() => setCreating(false)} onSaved={() => done('User created.')} />
      )}
      {editing && (
        <EditUserDialog user={editing} onClose={() => setEditing(null)} onSaved={() => done('User updated.')} />
      )}
      {resetting && (
        <ResetPasswordDialog user={resetting} onClose={() => setResetting(null)} onSaved={() => done('Password reset.')} />
      )}
    </Stack>
  );
}

function CreateUserDialog({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({ userName: '', fullName: '', password: '', role: 'Staff' as Role });
  return (
    <FormDialog title="New user" submitLabel="Create" onClose={onClose}
      disabled={!form.userName.trim() || !form.fullName.trim() || form.password.length < 8}
      onSubmit={async () => {
        await api('/users', 'POST', { ...form, userName: form.userName.trim(), fullName: form.fullName.trim() });
        onSaved();
      }}>
      <TextField label="User name" required value={form.userName} onChange={(e) => setForm({ ...form, userName: e.target.value })} />
      <TextField label="Full name" required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
      <TextField label="Initial password" type="password" required value={form.password}
        helperText="At least 8 characters." onChange={(e) => setForm({ ...form, password: e.target.value })} />
      <RoleSelect value={form.role} onChange={(role) => setForm({ ...form, role })} />
    </FormDialog>
  );
}

function EditUserDialog({ user, onClose, onSaved }: { user: UserDto; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({
    fullName: user.fullName,
    isActive: user.isActive,
    role: (user.roles[0] ?? 'Staff') as Role,
  });
  return (
    <FormDialog title={`Edit ${user.userName}`} submitLabel="Save" onClose={onClose}
      disabled={!form.fullName.trim()}
      onSubmit={async () => {
        await api(`/users/${user.id}`, 'PUT', { ...form, fullName: form.fullName.trim() });
        onSaved();
      }}>
      <TextField label="Full name" required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
      <RoleSelect value={form.role} onChange={(role) => setForm({ ...form, role })} />
      <FormControl fullWidth>
        <InputLabel id="user-active">Active</InputLabel>
        <Select labelId="user-active" label="Active" value={form.isActive ? 'yes' : 'no'}
          onChange={(e) => setForm({ ...form, isActive: e.target.value === 'yes' })}>
          <MenuItem value="yes">Yes</MenuItem>
          <MenuItem value="no">No</MenuItem>
        </Select>
      </FormControl>
    </FormDialog>
  );
}

function ResetPasswordDialog({ user, onClose, onSaved }: { user: UserDto; onClose: () => void; onSaved: () => void }) {
  const [password, setPassword] = useState('');
  return (
    <FormDialog title={`Reset password for ${user.userName}`} submitLabel="Reset" onClose={onClose}
      disabled={password.length < 8}
      onSubmit={async () => {
        await api(`/users/${user.id}/reset-password`, 'POST', { newPassword: password });
        onSaved();
      }}>
      <TextField label="New password" type="password" required value={password}
        helperText="At least 8 characters." onChange={(e) => setPassword(e.target.value)} />
    </FormDialog>
  );
}
