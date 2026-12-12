import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Alert, Box, Button, Card, CardContent, Stack, TextField, Typography } from '@mui/material';
import { useAuth } from '../auth/AuthContext';
import { ApiError } from '../api/http';
import { isDemoMode } from '../api/demo';

export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [userName, setUserName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await login(userName.trim(), password);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err instanceof ApiError && err.status === 401 ? 'Invalid user name or password.' : err instanceof ApiError ? err.message : err instanceof Error ? err.message : 'Could not reach the server.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Box sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center', p: 2 }}>
      <Card sx={{ width: 380, maxWidth: '100%' }}>
        <CardContent>
          <Typography sx={{ fontWeight: 600 }} variant="h5" gutterBottom>Kiruba GST Data Entry</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>Sign in to continue</Typography>
          <form onSubmit={submit}>
            <Stack spacing={2}>
              {isDemoMode && <Alert severity="info">Demo access: admin, auditor, or staff · password: demo123</Alert>}
              {error && <Alert severity="error">{error}</Alert>}
              <TextField label="User name" value={userName} onChange={(e) => setUserName(e.target.value)} autoFocus required />
              <TextField label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
              <Button type="submit" variant="contained" disabled={busy}>Sign in</Button>
            </Stack>
          </form>
        </CardContent>
      </Card>
    </Box>
  );
}
