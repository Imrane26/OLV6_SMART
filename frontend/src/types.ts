import type { Parcel } from './data';
export type Page = 'overview' | 'parcels' | 'analysis' | 'risks' | 'inspections' | 'admin' | 'accounts';
export type ServiceStatus = 'checking' | 'online' | 'degraded' | 'offline';
export type SelectParcel = (parcel: Parcel, open?: boolean) => void;
