// Mirrors the DTOs in backend/KirubaGST.Api/Common.cs. Enums are sent as strings.

export type Role = 'Admin' | 'Auditor' | 'Staff';
export type ClientStatus = 'Active' | 'Inactive';
export type RegistrationType = 'Regular' | 'Composition';
export type FilingFrequency = 'Monthly' | 'Quarterly';
export type InvoiceType = 'Purchase' | 'Sales';
export type SupplyType = 'Intra' | 'Inter';
export type InvoiceStatus = 'Draft' | 'Verified';
export type BooksMonthStatus = 'Open' | 'InReview' | 'Locked';

export interface UserDto {
  id: string;
  userName: string;
  fullName: string;
  isActive: boolean;
  roles: Role[];
}

export interface LoginResponse {
  token: string;
  expiresAtUtc: string;
  user: UserDto;
}

export interface ClientDto {
  id: string;
  clientCode: string;
  businessName: string;
  proprietorName: string | null;
  businessCategory: string | null;
  pan: string | null;
  mobile: string | null;
  email: string | null;
  address: string | null;
  state: string;
  status: ClientStatus;
  registrationDate: string;
}

export type ClientRequest = Omit<ClientDto, 'id'>;

export interface RegistrationDto {
  id: string;
  clientId: string;
  clientName: string;
  clientCode: string;
  gstin: string;
  legalName: string;
  stateCode: string;
  registrationType: RegistrationType;
  filingFrequency: FilingFrequency;
  isActive: boolean;
}

export interface RegistrationRequest {
  clientId: string;
  gstin: string;
  legalName: string;
  registrationType: RegistrationType;
  filingFrequency: FilingFrequency;
  isActive: boolean;
}

export interface BooksMonthDto {
  id: string;
  registrationId: string;
  year: number;
  month: number;
  financialYear: string;
  status: BooksMonthStatus;
  reopenReason: string | null;
  draftCount: number;
  verifiedCount: number;
  purchaseTaxable: number;
  purchaseGst: number;
  salesTaxable: number;
  salesGst: number;
}

export interface InvoiceDto {
  id: string;
  booksMonthId: string;
  invoiceType: InvoiceType;
  partyName: string;
  partyGstin: string | null;
  invoiceNumber: string;
  invoiceDate: string;
  financialYear: string;
  supplyType: SupplyType;
  gstRate: number;
  taxableValue: number;
  cgst: number;
  sgst: number;
  igst: number;
  total: number;
  status: InvoiceStatus;
  version: number;
  createdBy: string;
  updatedBy: string;
  verifiedBy: string | null;
}

export interface BookDetailDto {
  book: BooksMonthDto;
  invoices: InvoiceDto[];
}

export interface InvoiceRow {
  id?: string;
  version?: number;
  invoiceType: InvoiceType;
  partyName: string;
  partyGstin: string | null;
  invoiceNumber: string;
  invoiceDate: string;
  supplyType: SupplyType;
  gstRate: number;
  taxableValue: number;
}

export interface ImportInvoicesResult {
  rows: InvoiceRow[];
}

export interface SaveInvoicesResult {
  created: number;
  updated: number;
  unchanged: number;
  invoices: InvoiceDto[];
}

export interface PartySuggestion {
  partyName: string;
  partyGstin: string | null;
  count: number;
}

export interface DashboardBooksRow {
  booksMonthId: string;
  registrationId: string;
  legalName: string;
  gstin: string;
  year: number;
  month: number;
  status: BooksMonthStatus;
  draftCount: number;
}

export interface DashboardDto {
  registrations: number;
  booksOpen: number;
  booksInReview: number;
  booksLocked: number;
  draftInvoices: number;
  verifiedInvoices: number;
  recent: DashboardBooksRow[];
}

export interface AuditEntry {
  id: number;
  timestampUtc: string;
  userName: string;
  action: string;
  entityType: string;
  entityId: string;
  details: string | null;
}
