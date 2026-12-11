export type SupportedCountry = 'Nigeria' | 'Ghana' | 'Other';

export const SUPPORTED_COUNTRIES: ReadonlyArray<SupportedCountry> = ['Nigeria', 'Ghana', 'Other'];

export const NIGERIA_STATES: ReadonlyArray<string> = [
  'Abia',
  'Adamawa',
  'Akwa Ibom',
  'Anambra',
  'Bauchi',
  'Bayelsa',
  'Benue',
  'Borno',
  'Cross River',
  'Delta',
  'Ebonyi',
  'Edo',
  'Ekiti',
  'Enugu',
  'FCT Abuja',
  'Gombe',
  'Imo',
  'Jigawa',
  'Kaduna',
  'Kano',
  'Katsina',
  'Kebbi',
  'Kogi',
  'Kwara',
  'Lagos',
  'Nasarawa',
  'Niger',
  'Ogun',
  'Ondo',
  'Osun',
  'Oyo',
  'Plateau',
  'Rivers',
  'Sokoto',
  'Taraba',
  'Yobe',
  'Zamfara',
];

export const GHANA_REGIONS: ReadonlyArray<string> = [
  'Ahafo',
  'Ashanti',
  'Bono',
  'Bono East',
  'Central',
  'Eastern',
  'Greater Accra',
  'North East',
  'Northern',
  'Oti',
  'Savannah',
  'Upper East',
  'Upper West',
  'Volta',
  'Western',
  'Western North',
];

export function statesForCountry(country?: string): ReadonlyArray<string> {
  if (country === 'Ghana') return GHANA_REGIONS;
  if (country === 'Nigeria') return NIGERIA_STATES;
  return [];
}

export function formatStudioLocation(input: {
  town?: string;
  state?: string;
  country?: string;
  address?: string;
}): string {
  const parts = [input.town?.trim(), input.state?.trim()].filter(Boolean);
  const country = input.country?.trim();
  if (parts.length > 0) {
    return country && country !== 'Nigeria' ? `${parts.join(', ')} · ${country}` : parts.join(', ');
  }
  if (country) return country;
  return input.address?.trim() || 'Location not set';
}
