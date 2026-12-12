import { Box, CircularProgress, CssBaseline, ThemeProvider, createTheme } from '@mui/material';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './auth/AuthContext';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import ClientsPage from './pages/ClientsPage';
import RegistrationsPage from './pages/RegistrationsPage';
import RegistrationPage from './pages/RegistrationPage';
import BookPage from './pages/BookPage';
import AuditPage from './pages/AuditPage';
import UsersPage from './pages/UsersPage';
import AssignmentsPage from './pages/AssignmentsPage';
import type { ReactNode } from 'react';
import type { Role } from './api/types';

const theme = createTheme({
  palette: {
    primary: { main: '#1b5e20', dark: '#124416', light: '#e8f3ea', contrastText: '#ffffff' },
    secondary: { main: '#0d47a1' },
    background: { default: '#f5f7f5', paper: '#ffffff' },
    divider: '#e3e8e4',
    text: { primary: '#1d2521', secondary: '#5b6660' },
  },
  shape: { borderRadius: 10 },
  typography: {
    fontFamily: '"Segoe UI", Inter, system-ui, -apple-system, sans-serif',
    fontSize: 13.5,
    h5: { fontWeight: 650, letterSpacing: '-0.01em' },
    h6: { fontWeight: 600, letterSpacing: '-0.005em' },
    button: { fontWeight: 600, textTransform: 'none', letterSpacing: 0 },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: { body: { WebkitFontSmoothing: 'antialiased' } },
    },
    MuiTextField: { defaultProps: { size: 'small', variant: 'outlined' } },
    MuiSelect: { defaultProps: { size: 'small' } },
    MuiAutocomplete: { defaultProps: { size: 'small' } },
    MuiButton: {
      defaultProps: { size: 'small', disableElevation: true },
      styleOverrides: {
        root: { borderRadius: 8, paddingInline: 14 },
      },
    },
    MuiIconButton: { styleOverrides: { root: { borderRadius: 8 } } },
    MuiPaper: {
      styleOverrides: {
        root: { backgroundImage: 'none' },
        outlined: { borderColor: '#e3e8e4', boxShadow: '0 1px 2px rgba(16,24,20,0.04)' },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        root: { padding: '8px 12px', fontSize: 13, borderColor: '#eef2ef' },
        head: {
          fontWeight: 600, color: '#5b6660', fontSize: 12, textTransform: 'uppercase',
          letterSpacing: '0.04em', backgroundColor: '#f8faf8',
        },
      },
    },
    MuiChip: { styleOverrides: { root: { fontWeight: 500 } } },
    MuiAppBar: {
      defaultProps: { elevation: 0 },
      styleOverrides: { root: { backgroundImage: 'none', backgroundColor: '#1b5e20' } },
    },
    MuiToolbar: { styleOverrides: { root: { minHeight: '56px !important' } } },
    MuiListItemButton: {
      styleOverrides: {
        root: {
          margin: '2px 8px',
          borderRadius: 8,
          paddingBlock: 6,
          '&.active': { backgroundColor: '#e8f3ea', color: '#124416', fontWeight: 600 },
          '&.active .MuiListItemIcon-root': { color: '#1b5e20' },
        },
      },
    },
    MuiListItemIcon: { styleOverrides: { root: { minWidth: 36, color: '#5b6660' } } },
    MuiListItemText: { styleOverrides: { primary: { fontSize: 14 } } },
    MuiDialogTitle: { styleOverrides: { root: { fontWeight: 600, paddingBottom: 8 } } },
    MuiDialogActions: { styleOverrides: { root: { padding: '12px 20px' } } },
  },
});

function Protected({ children, roles }: { children: ReactNode; roles?: Role[] }) {
  const { user, ready, hasRole } = useAuth();
  if (!ready) {
    return (
      <Box sx={{ display: 'grid', placeItems: 'center', minHeight: '100vh' }}>
        <CircularProgress />
      </Box>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !hasRole(...roles)) return <Navigate to="/" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route
              element={
                <Protected>
                  <Layout />
                </Protected>
              }
            >
              <Route index element={<DashboardPage />} />
              <Route path="clients" element={<Protected roles={['Admin', 'Auditor']}><ClientsPage /></Protected>} />
              <Route path="registrations" element={<RegistrationsPage />} />
              <Route path="registrations/:id" element={<RegistrationPage />} />
              <Route path="books/:id" element={<BookPage />} />
              <Route path="audit" element={<Protected roles={['Admin', 'Auditor']}><AuditPage /></Protected>} />
              <Route path="users" element={<Protected roles={['Admin']}><UsersPage /></Protected>} />
              <Route path="assignments" element={<Protected roles={['Admin']}><AssignmentsPage /></Protected>} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
