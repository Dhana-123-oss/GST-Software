import { useState, type ReactElement } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import {
  AppBar, Box, Button, Divider, Drawer, IconButton, List, ListItemButton, ListItemIcon,
  ListItemText, Toolbar, Typography, Alert, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Stack, useMediaQuery, useTheme,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import DashboardIcon from '@mui/icons-material/Dashboard';
import BusinessIcon from '@mui/icons-material/Business';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import HistoryIcon from '@mui/icons-material/History';
import PeopleIcon from '@mui/icons-material/People';
import AssignmentIcon from '@mui/icons-material/Assignment';
import LogoutIcon from '@mui/icons-material/Logout';
import LockResetIcon from '@mui/icons-material/LockReset';
import { useAuth } from '../auth/AuthContext';
import { api, ApiError } from '../api/http';
import type { Role } from '../api/types';

const DRAWER_WIDTH = 220;

const NAV: { to: string; label: string; icon: ReactElement; roles?: Role[] }[] = [
  { to: '/', label: 'Dashboard', icon: <DashboardIcon /> },
  { to: '/clients', label: 'Clients', icon: <BusinessIcon />, roles: ['Admin', 'Auditor'] },
  { to: '/registrations', label: 'GST Registrations', icon: <ReceiptLongIcon /> },
  { to: '/audit', label: 'Audit Log', icon: <HistoryIcon />, roles: ['Admin', 'Auditor'] },
  { to: '/users', label: 'Users', icon: <PeopleIcon />, roles: ['Admin'] },
  { to: '/assignments', label: 'Assignments', icon: <AssignmentIcon />, roles: ['Admin'] },
];

function ChangePasswordDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  const close = () => {
    setCurrent(''); setNext(''); setConfirm(''); setError(null); setSaved(false);
    onClose();
  };

  const submit = async () => {
    if (next !== confirm) return setError('The new passwords do not match.');
    setBusy(true);
    setError(null);
    try {
      await api('/auth/change-password', 'POST', { currentPassword: current, newPassword: next });
      setSaved(true);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not change password.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onClose={close} fullWidth maxWidth="xs">
      <DialogTitle>Change password</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          {error && <Alert severity="error">{error}</Alert>}
          {saved && <Alert severity="success">Password changed.</Alert>}
          <TextField label="Current password" type="password" value={current} onChange={(e) => setCurrent(e.target.value)} />
          <TextField label="New password" type="password" value={next} onChange={(e) => setNext(e.target.value)}
            helperText="At least 10 characters, with upper, lower case and a digit." />
          <TextField label="Confirm new password" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={close}>Close</Button>
        <Button variant="contained" onClick={submit} disabled={busy || !current || !next}>Save</Button>
      </DialogActions>
    </Dialog>
  );
}

export default function Layout() {
  const { user, logout, hasRole } = useAuth();
  const navigate = useNavigate();
  const [pwOpen, setPwOpen] = useState(false);
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'));
  const [navOpen, setNavOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      <AppBar position="fixed" sx={{ zIndex: (t) => t.zIndex.drawer + 1 }}>
        <Toolbar>
          {!isDesktop && (
            <IconButton color="inherit" edge="start" title="Menu" onClick={() => setNavOpen(true)} sx={{ mr: 1 }}>
              <MenuIcon />
            </IconButton>
          )}
          <Typography variant="h6" noWrap sx={{ flexGrow: 1, minWidth: 0, fontSize: { xs: 16, sm: 20 } }}>
            {isDesktop ? 'Kiruba Auditor Office — GST Data Entry' : 'Kiruba GST Data Entry'}
          </Typography>
          <Typography variant="body2" noWrap sx={{ mr: 2, display: { xs: 'none', sm: 'block' } }}>
            {user?.fullName} ({user?.roles.join(', ')})
          </Typography>
          <IconButton color="inherit" title="Change password" onClick={() => setPwOpen(true)}>
            <LockResetIcon />
          </IconButton>
          <IconButton color="inherit" title="Log out" onClick={handleLogout}>
            <LogoutIcon />
          </IconButton>
        </Toolbar>
      </AppBar>

      <Drawer
        variant={isDesktop ? 'permanent' : 'temporary'}
        open={isDesktop || navOpen}
        onClose={() => setNavOpen(false)}
        sx={{ width: isDesktop ? DRAWER_WIDTH : 0, flexShrink: 0, [`& .MuiDrawer-paper`]: { width: DRAWER_WIDTH, boxSizing: 'border-box' } }}
      >
        <Toolbar />
        <List>
          {NAV.filter((n) => !n.roles || hasRole(...n.roles)).map((n) => (
            <ListItemButton key={n.to} component={NavLink} to={n.to} end={n.to === '/'} onClick={() => setNavOpen(false)}>
              <ListItemIcon>{n.icon}</ListItemIcon>
              <ListItemText primary={n.label} />
            </ListItemButton>
          ))}
        </List>
        <Divider />
      </Drawer>

      <Box component="main" sx={{ flexGrow: 1, p: { xs: 2, sm: 3 }, minWidth: 0 }}>
        <Toolbar />
        <Outlet />
      </Box>

      <ChangePasswordDialog open={pwOpen} onClose={() => setPwOpen(false)} />
    </Box>
  );
}
