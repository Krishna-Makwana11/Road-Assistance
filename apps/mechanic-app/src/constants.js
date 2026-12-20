export const TICKET_STATUS = {
  OPEN: 'open',
  ACCEPTED: 'accepted',
  ON_THE_WAY: 'on_the_way',
  DONE: 'done',
  CANCELLED: 'cancelled',
  REJECTED: 'rejected',
};

export const GARAGE_STATUS = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
};

export const SERVICE_TYPES = [
  { key: 'puncture', label: 'Tyre Puncture' },
  { key: 'battery', label: 'Battery Jumpstart' },
  { key: 'towing', label: 'Towing Service' },
  { key: 'engine', label: 'Engine Repair' },
  { key: 'fuel', label: 'Fuel Delivery' },
];
