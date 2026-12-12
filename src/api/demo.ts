import type { BookDetailDto, BooksMonthDto, ClientDto, DashboardDto, InvoiceDto, RegistrationDto, UserDto } from './types';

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

const booksKey = 'kiruba.demo.books';
const seededBooks: BooksMonthDto[] = [
  { id: 'b1', registrationId: 'r1', year: 2026, month: 11, financialYear: '2026-27', status: 'Open', reopenReason: null, draftCount: 3, verifiedCount: 4, purchaseTaxable: 185000, purchaseGst: 33300, salesTaxable: 326000, salesGst: 58680 },
  { id: 'b2', registrationId: 'r2', year: 2026, month: 10, financialYear: '2026-27', status: 'InReview', reopenReason: null, draftCount: 0, verifiedCount: 8, purchaseTaxable: 240000, purchaseGst: 43200, salesTaxable: 410000, salesGst: 73800 },
  { id: 'b3', registrationId: 'r3', year: 2026, month: 9, financialYear: '2026-27', status: 'Locked', reopenReason: null, draftCount: 0, verifiedCount: 6, purchaseTaxable: 124000, purchaseGst: 22320, salesTaxable: 298000, salesGst: 53640 },
];
const demoBooks = (): BooksMonthDto[] => {
  try { return JSON.parse(localStorage.getItem(booksKey) ?? 'null') ?? seededBooks; }
  catch { return seededBooks; }
};
const persistBooks = (books: BooksMonthDto[]) => localStorage.setItem(booksKey, JSON.stringify(books));

const invoiceKey = 'kiruba.demo.invoices';
function demoInvoices(): InvoiceDto[] {
  try { const saved = JSON.parse(localStorage.getItem(invoiceKey) ?? 'null'); if (saved) return saved; } catch { /* seed below */ }
  const seed: InvoiceDto[] = [
    { id: 'i1', booksMonthId: 'b1', invoiceType: 'Purchase', partyName: 'Chennai Paper Mart', partyGstin: '33AABCC1234A1Z2', invoiceNumber: 'CPM/2611/084', invoiceDate: '2026-11-04', financialYear: '2026-27', supplyType: 'Intra', gstRate: 18, taxableValue: 28500, cgst: 2565, sgst: 2565, igst: 0, total: 33630, status: 'Verified', version: 1, createdBy: 'staff', updatedBy: 'staff', verifiedBy: 'auditor' },
    { id: 'i2', booksMonthId: 'b1', invoiceType: 'Sales', partyName: 'Vijay Stores', partyGstin: null, invoiceNumber: 'SLT/2611/019', invoiceDate: '2026-11-06', financialYear: '2026-27', supplyType: 'Intra', gstRate: 5, taxableValue: 42000, cgst: 1050, sgst: 1050, igst: 0, total: 44100, status: 'Verified', version: 1, createdBy: 'staff', updatedBy: 'staff', verifiedBy: 'auditor' },
    { id: 'i3', booksMonthId: 'b1', invoiceType: 'Purchase', partyName: 'Metro Packaging', partyGstin: '33AAKCM4321B1Z7', invoiceNumber: 'MP-5518', invoiceDate: '2026-11-12', financialYear: '2026-27', supplyType: 'Inter', gstRate: 18, taxableValue: 12500, cgst: 0, sgst: 0, igst: 2250, total: 14750, status: 'Draft', version: 1, createdBy: 'staff', updatedBy: 'staff', verifiedBy: null },
    { id: 'i4', booksMonthId: 'b1', invoiceType: 'Sales', partyName: 'Kaveri Supermarket', partyGstin: null, invoiceNumber: 'SLT/2611/027', invoiceDate: '2026-11-18', financialYear: '2026-27', supplyType: 'Intra', gstRate: 18, taxableValue: 68000, cgst: 6120, sgst: 6120, igst: 0, total: 80240, status: 'Draft', version: 1, createdBy: 'staff', updatedBy: 'staff', verifiedBy: null },
  ];
  localStorage.setItem(invoiceKey, JSON.stringify(seed)); return seed;
}

function monthBook(id: string, registrationId: string, year: number, month: number): BooksMonthDto {
  const existing = demoBooks().find((b) => b.registrationId === registrationId && b.year === year && b.month === month);
  if (existing) return existing;
  return { id, registrationId, year, month, financialYear: month >= 4 ? `${year}-${String(year + 1).slice(-2)}` : `${year - 1}-${String(year).slice(-2)}`, status: 'Open', reopenReason: null, draftCount: 0, verifiedCount: 0, purchaseTaxable: 0, purchaseGst: 0, salesTaxable: 0, salesGst: 0 };
}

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
  else if (route.startsWith('/registrations/') && route.endsWith('/books')) { const id = route.split('/')[2]; result = demoBooks().filter((b) => b.registrationId === id); }
  else if (route.startsWith('/registrations/') && route.endsWith('/parties')) { const q = (params.get('q') ?? '').toLowerCase(); result = demoInvoices().filter((i) => i.partyName.toLowerCase().includes(q)).map((i) => ({ partyName: i.partyName, partyGstin: i.partyGstin, count: 1 })); }
  else if (route.startsWith('/registrations/') && method === 'GET') result = data.registrations.find((r) => r.id === route.split('/')[2]) ?? null;
  else if (route.startsWith('/registrations/') && method === 'PUT') { const i = data.registrations.findIndex((r) => r.id === route.split('/')[2]); if (i >= 0) { data.registrations[i] = { ...data.registrations[i], ...(body as object) }; save(data); result = data.registrations[i]; } }
  else if (route === '/books/open' && method === 'POST') { const input = body as { registrationId: string; year: number; month: number }; const book = monthBook(`b${Date.now()}`, input.registrationId, Number(input.year), Number(input.month)); const all = demoBooks(); if (!all.some((b) => b.id === book.id)) all.push(book); persistBooks(all); result = book; }
  else if (route.startsWith('/books/') && route.endsWith('/invoices') && method === 'POST') { const id = route.split('/')[2]; const rows = (body as { rows: Array<Record<string, unknown>> }).rows; const all = demoInvoices(); const saved = rows.map((row) => { const taxable = Number(row.taxableValue) || 0; const rate = Number(row.gstRate) || 0; const intra = row.supplyType === 'Intra'; const gst = taxable * rate / 100; const invoice: InvoiceDto = { id: String(row.id ?? `i${Date.now()}${Math.random().toString(36).slice(2,6)}`), booksMonthId: id, invoiceType: row.invoiceType as InvoiceDto['invoiceType'], partyName: String(row.partyName ?? ''), partyGstin: row.partyGstin as string | null, invoiceNumber: String(row.invoiceNumber ?? ''), invoiceDate: String(row.invoiceDate ?? ''), financialYear: '2026-27', supplyType: row.supplyType as InvoiceDto['supplyType'], gstRate: rate, taxableValue: taxable, cgst: intra ? gst / 2 : 0, sgst: intra ? gst / 2 : 0, igst: intra ? 0 : gst, total: taxable + gst, status: 'Draft', version: Number(row.version ?? 0) + 1, createdBy: demoMe()?.userName ?? 'admin', updatedBy: demoMe()?.userName ?? 'admin', verifiedBy: null }; const i = all.findIndex((x) => x.id === invoice.id); if (i >= 0) all[i] = invoice; else all.push(invoice); return invoice; }); localStorage.setItem(invoiceKey, JSON.stringify(all)); result = { created: saved.length, updated: 0, unchanged: 0, invoices: saved }; }
  else if (route.startsWith('/books/') && method === 'GET') { const id = route.split('/')[2]; const book = demoBooks().find((b) => b.id === id) ?? seededBooks.find((b) => b.id === id); result = book ? { book, invoices: demoInvoices().filter((i) => i.booksMonthId === id) } satisfies BookDetailDto : null; }
  else if (route.startsWith('/books/') && route.endsWith('/verify')) { const ids = (body as { ids: string[] }).ids; const all = demoInvoices().map((i) => ids.includes(i.id) ? { ...i, status: 'Verified' as const, verifiedBy: demoMe()?.userName ?? 'auditor' } : i); localStorage.setItem(invoiceKey, JSON.stringify(all)); result = undefined; }
  else if (route.startsWith('/books/') && (route.endsWith('/lock') || route.endsWith('/submit-review') || route.endsWith('/reopen'))) { const id = route.split('/')[2]; const books = demoBooks().map((b) => b.id === id ? { ...b, status: route.endsWith('/lock') ? 'Locked' as const : route.endsWith('/submit-review') ? 'InReview' as const : 'Open' as const, reopenReason: route.endsWith('/reopen') ? String((body as { reason?: string } | undefined)?.reason ?? '') : null } : b); persistBooks(books); result = undefined; }
  else if (route.startsWith('/invoices/') && method === 'DELETE') { const id = route.split('/')[2]; localStorage.setItem(invoiceKey, JSON.stringify(demoInvoices().filter((i) => i.id !== id))); result = undefined; }
  else if (route === '/users') result = users;
  else if (route === '/users/registration-options') result = data.registrations;
  else if (route.startsWith('/users/') && route.endsWith('/assignments')) result = data.registrations.map((r) => r.id);
  else if (route.startsWith('/audit')) result = [];
  else if (route === '/auth/change-password' || route.includes('/reset-password') || route.includes('/assignments')) result = undefined;
  return result as T;
}
