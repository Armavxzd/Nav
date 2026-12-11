/** Patient intake session (sessionStorage). Not authentication: no passwords, no server-side data. */
export const PATIENT_STORAGE_KEY = 'sh_auth_user';
export const MOBILITY_OPTIONS = [
  { id: 'none', label: 'No assistance required.', short: 'I can walk on my own' },
  { id: 'walking_support', label: 'Walking support.', short: 'Walking support' },
  { id: 'wheelchair', label: 'Wheelchair.', short: 'Wheelchair' },
  { id: 'stretcher', label: 'Stretcher.', short: 'Stretcher' }
];
export const APPOINTMENT_DEPARTMENTS = [
  { id: '', label: 'Not sure (General Medicine will see me first)' },
  { id: 'G101', label: 'General Medicine' }, { id: 'G102', label: 'Cardiology' },
  { id: 'G103', label: 'Neurology' }, { id: 'G104', label: 'Orthopedics' },
  { id: 'G105', label: 'Pediatrics' }, { id: 'G106', label: 'Dermatology' },
  { id: 'G107', label: 'ENT' }, { id: 'G108', label: 'Gynecology' },
  { id: 'D101', label: 'Laboratory' }, { id: 'D102', label: 'X-ray' },
  { id: 'D103', label: 'Ultrasound' }, { id: 'D104', label: 'Sample Collection' },
  { id: 'S101', label: 'Pharmacy' }
];

export function savePatientInfo({ name, age, visitType = 'primary', referredBy = '', mobility = 'none', department = '', emergency = false }) {
  const m = MOBILITY_OPTIONS.find(o => o.id === mobility) || MOBILITY_OPTIONS[0];
  const cleanName = (name || '').trim() || 'Patient';
  const session = {
    type: 'patient', name: cleanName, age: Number(age), visitType, referredBy: referredBy.trim(),
    mobility: m.id, mobilityLabel: m.label, department: emergency ? 'E101' : department,
    displayName: `${cleanName}${Number.isFinite(Number(age)) && age !== '' ? ` (${Number(age)}y)` : ''}`,
    role: emergency ? 'emergency' : 'patient', emergencyMode: emergency, savedAt: new Date().toISOString()
  };
  sessionStorage.setItem(PATIENT_STORAGE_KEY, JSON.stringify(session));
  return session;
}
export function getSession() {
  try { return JSON.parse(sessionStorage.getItem(PATIENT_STORAGE_KEY)); } catch { return null; }
}
export function clearPatientInfo() { sessionStorage.removeItem(PATIENT_STORAGE_KEY); }
