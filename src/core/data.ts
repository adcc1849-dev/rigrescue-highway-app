import { HighwayCorridor, ServiceType } from './validation';

export interface ServiceCatalogItem {
  id: string;
  name: ServiceType;
  badge: string;
  symbol: string;
  description: string;
  typicalEtaMin: number;
  baseRange: [number, number];
  ecosystemStage: 'core' | 'expanded';
}

export interface MechanicPartner {
  id: string;
  name: string;
  corridor: HighwayCorridor;
  landmark: string;
  phoneMasked: string;
  distanceKm: number;
  etaMinutes: number;
  rating: number;
  jobsCompleted: number;
  is24x7: boolean;
  verified: boolean;
  specialties: ServiceType[];
  minChargeInr: number;
  maxChargeInr: number;
}

export const COMMISSION_RATE = 0.08; // Transparent 8% booking commission model

export const SERVICE_CATALOG: ServiceCatalogItem[] = [
  {
    id: 'srv-engine',
    name: 'Engine Breakdown',
    badge: 'Core · 24×7',
    symbol: '⚙',
    description: 'Overheating, fuel-line airlock, belt snaps, and roadside heavy diesel diagnostics.',
    typicalEtaMin: 22,
    baseRange: [1800, 3200],
    ecosystemStage: 'core',
  },
  {
    id: 'srv-towing',
    name: 'Towing',
    badge: 'Ecosystem',
    symbol: '⇄',
    description: 'Heavy-duty flatbed & under-lift recovery rigs rated for 12-Whl and trailer axles.',
    typicalEtaMin: 35,
    baseRange: [3500, 6800],
    ecosystemStage: 'expanded',
  },
  {
    id: 'srv-tyre',
    name: 'Tyre Puncture',
    badge: 'Ecosystem',
    symbol: '◎',
    description: 'Mobile tube/tubeless patch, spare wheel swap, and pneumatic torque checks.',
    typicalEtaMin: 18,
    baseRange: [600, 1400],
    ecosystemStage: 'expanded',
  },
  {
    id: 'srv-battery',
    name: 'Battery Help',
    badge: 'Ecosystem',
    symbol: '⚡',
    description: '24V commercial jump-start, alternator check, and emergency battery replacement.',
    typicalEtaMin: 20,
    baseRange: [700, 1600],
    ecosystemStage: 'expanded',
  },
  {
    id: 'srv-electrician',
    name: 'Electrician',
    badge: 'Ecosystem',
    symbol: '🔌',
    description: 'Starter motor wiring, ECU sensor scan, headlamp harness, and fuse diagnostics.',
    typicalEtaMin: 24,
    baseRange: [1100, 2400],
    ecosystemStage: 'expanded',
  },
  {
    id: 'srv-fuel',
    name: 'Coolant & Fuel',
    badge: 'Ecosystem',
    symbol: '⛽',
    description: 'Emergency diesel top-up, DEF/AdBlue refill, and radiator coolant delivery.',
    typicalEtaMin: 25,
    baseRange: [500, 1200],
    ecosystemStage: 'expanded',
  },
];

export const SAMPLE_PARTNERS: MechanicPartner[] = [
  {
    id: 'mech-sharma-nh48',
    name: 'Sharma Highway Garage',
    corridor: 'NH-48 · Jaipur–Delhi Hwy',
    landmark: 'Near Shahpura Toll · KM 184',
    phoneMasked: '+91 98XXX XX410',
    distanceKm: 4.2,
    etaMinutes: 18,
    rating: 4.8,
    jobsCompleted: 124,
    is24x7: true,
    verified: true,
    specialties: ['Engine Breakdown', 'Electrician', 'Coolant & Fuel'],
    minChargeInr: 1800,
    maxChargeInr: 2500,
  },
  {
    id: 'mech-rathore-tyres',
    name: 'Rathore Heavy Tyre & Tow',
    corridor: 'NH-48 · Jaipur–Delhi Hwy',
    landmark: 'Kotputli Bypass · KM 162',
    phoneMasked: '+91 97XXX XX812',
    distanceKm: 7.6,
    etaMinutes: 24,
    rating: 4.7,
    jobsCompleted: 208,
    is24x7: true,
    verified: true,
    specialties: ['Tyre Puncture', 'Towing', 'Battery Help'],
    minChargeInr: 800,
    maxChargeInr: 4200,
  },
  {
    id: 'mech-yadav-nh44',
    name: 'Yadav Fleet Diesel Works',
    corridor: 'NH-44 · Agra–Gwalior Hwy',
    landmark: 'Dholpur Industrial Cut · KM 58',
    phoneMasked: '+91 96XXX XX209',
    distanceKm: 5.4,
    etaMinutes: 20,
    rating: 4.9,
    jobsCompleted: 165,
    is24x7: true,
    verified: true,
    specialties: ['Engine Breakdown', 'Battery Help', 'Coolant & Fuel'],
    minChargeInr: 1500,
    maxChargeInr: 2900,
  },
  {
    id: 'mech-sahil-mpe',
    name: 'Expressway Rescue & Crane',
    corridor: 'Mumbai–Pune Expressway',
    landmark: 'Khalapur Exit · KM 34',
    phoneMasked: '+91 91XXX XX553',
    distanceKm: 3.9,
    etaMinutes: 16,
    rating: 4.8,
    jobsCompleted: 312,
    is24x7: true,
    verified: true,
    specialties: ['Towing', 'Engine Breakdown', 'Tyre Puncture', 'Electrician'],
    minChargeInr: 2200,
    maxChargeInr: 5800,
  },
  {
    id: 'mech-verma-nh19',
    name: 'Verma Truck Auto Electrical',
    corridor: 'NH-19 · Kanpur–Varanasi',
    landmark: 'Fatehpur Outer Ring · KM 79',
    phoneMasked: '+91 94XXX XX771',
    distanceKm: 6.1,
    etaMinutes: 23,
    rating: 4.6,
    jobsCompleted: 97,
    is24x7: true,
    verified: true,
    specialties: ['Electrician', 'Battery Help', 'Engine Breakdown'],
    minChargeInr: 1100,
    maxChargeInr: 2600,
  },
  {
    id: 'mech-konkan-nh66',
    name: 'Konkan Axle & Recovery',
    corridor: 'NH-66 · Panvel–Goa Hwy',
    landmark: 'Mahad Service Lane · KM 118',
    phoneMasked: '+91 90XXX XX634',
    distanceKm: 8.8,
    etaMinutes: 28,
    rating: 4.7,
    jobsCompleted: 89,
    is24x7: false,
    verified: true,
    specialties: ['Towing', 'Tyre Puncture', 'Coolant & Fuel'],
    minChargeInr: 950,
    maxChargeInr: 4600,
  },
];
