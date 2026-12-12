import type { ClientDto, DashboardDto, RegistrationDto, UserDto } from './types';

// Set VITE_DEMO_MODE=false on the hosting provider when the API is available.
export const isDemoMode = import.meta.env.VITE_DEMO_MODE !== 'false';

const users: UserDto[] = [
  { id: 'demo-admin', userName: 'admin', fullName: 'K. Dhanalakshmi', isActive: true, roles: ['Admin'] },
  { id: 'demo-auditor', userName: 'auditor', fullName: 'R. Priya', isActive: true, roles: ['Auditor'] },
  { id: 'demo-staff', userName: 'staff', fullName: 'S. Kumar', isActive: true, roles: ['Staff'] },
];

export function demoMe(): UserDto | null {
  if (!isDemoMode) return null;
  const id = localStorage.getItem('kiruba.token')?.replace('demo-', '');
  return users.find((user) => user.id === id) ?? null;
}

export function demoLogin(userName: string, password: string): UserDto {
  const user = users.find((item) => item.userName === userName.toLowerCase());
  if (!user || password !== 'demo123') throw new Error('Use admin, auditor, or staff with password demo123.');
  return user;
}

const clients: ClientDto[] = [
  { id: 'c1', clientCode: 'KGS-001', businessName: 'Sri Lakshmi Traders', proprietorName: 'Lakshmi Narayanan', businessCategory: 'Wholesale trading', pan: 'AABPL1234C', mobile: '+91 98400 12345', email: 'accounts@lakshmitraders.in', address: 'T. Nagar, Chennai', state: 'Tamil Nadu', status: 'Active', registrationDate: '2021-04-01' },
  { id: 'c2', clientCode: 'KGS-002', businessName: 'Greenfield Foods', proprietorName: 'Arun Kumar', businessCategory: 'Food products', pan: 'AAQFG2345D', mobile: '+91 98401 23456', email: 'finance@greenfield.in', address: 'Coimbatore, Tamil Nadu', state: 'Tamil Nadu', status: 'Active', registrationDate: '2020-08-15' },
  { id: 'c3', clientCode: 'KGS-003', businessName: 'Coromandel Textiles', proprietorName: 'Meena Ravi', businessCategory: 'Textiles', pan: 'AAEFC3456E', mobile: '+91 98402 34567', email: 'books@coromandel.in', address: 'Erode, Tamil Nadu', state: 'Tamil Nadu', status: 'Active', registrationDate: '2022-01-10' },
  { id: 'c4', clientCode: 'KGS-004', businessName: 'Bluewave Systems', proprietorName: 'Vijay Anand', businessCategory: 'IT services', pan: 'AAGFB4567F', mobile: '+91 98403 45678', email: 'accounts@bluewave.in', address: 'OMR, Chennai', state: 'Tamil Nadu', status: 'Inactive', registrationDate: '2019-06-01' },
];

const registrations: RegistrationDto[] = [
  { id: 'r1', clientId: 'c1', clientName: clients[0].businessName, clientCode: clients[0].clientCode, gstin: '33AABPL1234C1Z5', legalName: clients[0].businessName, stateCode: '33', registrationType: 'Regular', filingFrequency: 'Monthly', isActive: true },
  { id: 'r2', clientId: 'c2', clientName: clients[1].businessName, clientCode: clients[1].clientCode, gstin: '33AAQFG2345D1Z2', legalName: clients[1].businessName, stateCode: '33', registrationType: 'Regular', filingFrequency: 'Quarterly', isActive: true },
  { id: 'r3', clientId: 'c3', clientName: clients[2].businessName, clientCode: clients[2].clientCode, gstin: '33AAEFC3456E1Z8', legalName: clients[2].businessName, stateCode: '33', registrationType: 'Composition', filingFrequency: 'Quarterly', isActive: true },
  { id: 'r4', clientId: 'c4', clientName: clients[3].businessName, clientCode: clients[3].clientCode, gstin: '33AAGFB4567F1Z1', legalName: clients[3].businessName, stateCode: '33', registrationType: 'Regular', filingFrequency: 'Monthly', isActive: false },
];

const recent = [
  { booksMonthId: 'b1', registrationId: 'r1', legalName: 'Sri Lakshmi Traders', gstin: '33AABPL1234C1Z5', year: 2026, month: 11, status: 'Open' as const, draftCount: 3 },
  { booksMonthId: 'b2', registrationId: 'r2', legalName: 'Greenfield Foods', gstin: '33AAQFG2345D1Z2', year: 2026, month: 10, status: 'InReview' as const, draftCount: 0 },
  { booksMonthId: 'b3', registrationId: 'r3', legalName: 'Coromandel Textiles', gstin: '33AAEFC3456E1Z8', year: 2026, month: 9, status: 'Locked' as const, draftCount: 0 },
];

const key = 'kiruba.demo.data';
function state(): { clients: ClientDto[]; registrations: RegistrationDto[] } {
  try { return JSON.parse(localStorage.getItem(key) ?? 'null') ?? { clients, registrations }; }
  catch { return { clients, registrations }; }
}
function save(data: ReturnType<typeof state>) { localStorage.setItem(key, JSON.stringify(data)); }

export function demoApi<T>(path: string, method = 'GET', body?: unknown): T {
  const [route, query = ''] = path.split('?');
  const params = new URLSearchParams(query);
  const data = state();
  let result: unknown = [];
  if (route === '/dashboard') result = { registrations: 18, booksOpen: 6, booksInReview: 3, booksLocked: 9, draftInvoices: 24, verifiedInvoices: 86, recent } satisfies DashboardDto;
  else if (route === '/clients' && method === 'GET') result = data.clients.filter((c) => !params.get('q') || `${c.businessName} ${c.clientCode}`.toLowerCase().includes(params.get('q')!.toLowerCase()));
  else if (route === '/clients' && method === 'POST') { const row = { ...(body as object), id: `c${Date.now()}` } as ClientDto; data.clients.push(row); save(data); result = row; }
  else if (route.startsWith('/clients/') && method === 'PUT') { const i = data.clients.findIndex((c) => c.id === route.split('/')[2]); if (i >= 0) data.clients[i] = { ...data.clients[i], ...(body as object) }; save(data); result = data.clients[i]; }
  else if (route === '/registrations' && method === 'GET') result = data.registrations.filter((r) => (!params.get('q') || `${r.clientName} ${r.gstin} ${r.legalName}`.toLowerCase().includes(params.get('q')!.toLowerCase())) && (!params.get('registrationType') || r.registrationType === params.get('registrationType')) && (!params.get('filingFrequency') || r.filingFrequency === params.get('filingFrequency')) && (!params.get('isActive') || String(r.isActive) === params.get('isActive')));
  else if (route === '/registrations' && method === 'POST') { const input = body as Omit<RegistrationDto, 'id'|'clientName'|'clientCode'|'stateCode'>; const client = data.clients.find((c) => c.id === input.clientId); const row: RegistrationDto = { ...input, id: `r${Date.now()}`, clientName: client?.businessName ?? 'Demo Client', clientCode: client?.clientCode ?? 'KGS-DEMO', stateCode: '33' }; data.registrations.push(row); save(data); result = row; }
  else if (route === '/users') result = users;
  else if (route === '/users/registration-options') result = data.registrations;
  else if (route.startsWith('/users/') && route.endsWith('/assignments')) result = data.registrations.map((r) => r.id);
  else if (route.startsWith('/audit')) result = [];
  else if (route === '/auth/change-password' || route.includes('/reset-password') || route.includes('/assignments')) result = undefined;
  return result as T;
}
