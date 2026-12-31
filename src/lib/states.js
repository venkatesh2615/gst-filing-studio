export const GST_STATES = [
  { code: '01', name: 'JAMMU AND KASHMIR' },
  { code: '02', name: 'HIMACHAL PRADESH' },
  { code: '03', name: 'PUNJAB' },
  { code: '04', name: 'CHANDIGARH' },
  { code: '05', name: 'UTTARAKHAND' },
  { code: '06', name: 'HARYANA' },
  { code: '07', name: 'DELHI' },
  { code: '08', name: 'RAJASTHAN' },
  { code: '09', name: 'UTTAR PRADESH' },
  { code: '10', name: 'BIHAR' },
  { code: '11', name: 'SIKKIM' },
  { code: '12', name: 'ARUNACHAL PRADESH' },
  { code: '13', name: 'NAGALAND' },
  { code: '14', name: 'MANIPUR' },
  { code: '15', name: 'MIZORAM' },
  { code: '16', name: 'TRIPURA' },
  { code: '17', name: 'MEGHALAYA' },
  { code: '18', name: 'ASSAM' },
  { code: '19', name: 'WEST BENGAL' },
  { code: '20', name: 'JHARKHAND' },
  { code: '21', name: 'ODISHA' },
  { code: '22', name: 'CHHATTISGARH' },
  { code: '23', name: 'MADHYA PRADESH' },
  { code: '24', name: 'GUJARAT' },
  { code: '26', name: 'DADRA AND NAGAR HAVELI AND DAMAN AND DIU' },
  { code: '27', name: 'MAHARASHTRA' },
  { code: '28', name: 'ANDHRA PRADESH' },
  { code: '29', name: 'KARNATAKA' },
  { code: '30', name: 'GOA' },
  { code: '31', name: 'LAKSHADWEEP' },
  { code: '32', name: 'KERALA' },
  { code: '33', name: 'TAMIL NADU' },
  { code: '34', name: 'PUDUCHERRY' },
  { code: '35', name: 'ANDAMAN AND NICOBAR ISLANDS' },
  { code: '36', name: 'TELANGANA' },
  { code: '37', name: 'ANDHRA PRADESH' },
  { code: '38', name: 'LADAKH' },
  { code: '97', name: 'OTHER TERRITORY' },
];

// Official active POS code per state name (Andhra Pradesh is 37 post-bifurcation)
export const STATE_NAME_TO_CODE = {
  'JAMMU AND KASHMIR': '01',
  'HIMACHAL PRADESH': '02',
  PUNJAB: '03',
  CHANDIGARH: '04',
  UTTARAKHAND: '05',
  HARYANA: '06',
  DELHI: '07',
  RAJASTHAN: '08',
  'UTTAR PRADESH': '09',
  BIHAR: '10',
  SIKKIM: '11',
  'ARUNACHAL PRADESH': '12',
  NAGALAND: '13',
  MANIPUR: '14',
  MIZORAM: '15',
  TRIPURA: '16',
  MEGHALAYA: '17',
  ASSAM: '18',
  'WEST BENGAL': '19',
  JHARKHAND: '20',
  ODISHA: '21',
  CHHATTISGARH: '22',
  'MADHYA PRADESH': '23',
  GUJARAT: '24',
  'DADRA AND NAGAR HAVELI AND DAMAN AND DIU': '26',
  MAHARASHTRA: '27',
  KARNATAKA: '29',
  GOA: '30',
  LAKSHADWEEP: '31',
  KERALA: '32',
  'TAMIL NADU': '33',
  PUDUCHERRY: '34',
  'ANDAMAN AND NICOBAR ISLANDS': '35',
  TELANGANA: '36',
  'ANDHRA PRADESH': '37',
  LADAKH: '38',
  'OTHER TERRITORY': '97',
};

export const CODE_TO_STATE_NAME = Object.fromEntries(
  GST_STATES.map((s) => [s.code, s.name])
);
// Ensure 37 and 28 both display Andhra Pradesh cleanly
CODE_TO_STATE_NAME['28'] = 'ANDHRA PRADESH';
CODE_TO_STATE_NAME['37'] = 'ANDHRA PRADESH';

const STATE_ALIASES = {
  'ANDAMAN & NICOBAR ISLANDS': 'ANDAMAN AND NICOBAR ISLANDS',
  'ANDAMAN & NICOBAR': 'ANDAMAN AND NICOBAR ISLANDS',
  'ANDAMAN AND NICOBAR': 'ANDAMAN AND NICOBAR ISLANDS',
  'JAMMU & KASHMIR': 'JAMMU AND KASHMIR',
  'J&K': 'JAMMU AND KASHMIR',
  'J & K': 'JAMMU AND KASHMIR',
  'DADRA & NAGAR HAVELI AND DAMAN & DIU': 'DADRA AND NAGAR HAVELI AND DAMAN AND DIU',
  'DADRA AND NAGAR HAVELI': 'DADRA AND NAGAR HAVELI AND DAMAN AND DIU',
  'DADRA & NAGAR HAVELI': 'DADRA AND NAGAR HAVELI AND DAMAN AND DIU',
  'DAMAN AND DIU': 'DADRA AND NAGAR HAVELI AND DAMAN AND DIU',
  'DAMAN & DIU': 'DADRA AND NAGAR HAVELI AND DAMAN AND DIU',
  'DNH & DD': 'DADRA AND NAGAR HAVELI AND DAMAN AND DIU',
  'DNH AND DD': 'DADRA AND NAGAR HAVELI AND DAMAN AND DIU',
  'NCT OF DELHI': 'DELHI',
  'NEW DELHI': 'DELHI',
  ORISSA: 'ODISHA',
  PONDICHERRY: 'PUDUCHERRY',
  UTTARANCHAL: 'UTTARAKHAND',
  CHATTISGARH: 'CHHATTISGARH',
  'ANDHRA PRADESH (NEW)': 'ANDHRA PRADESH',
  'ANDHRA PRADESH (BEFORE DIVISION)': 'ANDHRA PRADESH',
  'TAMILNADU': 'TAMIL NADU',
  'WESTBENGAL': 'WEST BENGAL',
  'THE DADRA AND NAGAR HAVELI AND DAMAN AND DIU': 'DADRA AND NAGAR HAVELI AND DAMAN AND DIU',
};

/**
 * Normalize any raw state string from Meesho or Amazon (e.g. "33-Tamil Nadu",
 * "ANDAMAN & NICOBAR ISLANDS", "Orissa") into canonical GST uppercase name + POS code.
 */
export function normalizeState(raw) {
  if (raw == null) return { name: 'UNKNOWN', code: '00', matched: false };
  let str = String(raw).trim();
  if (!str) return { name: 'UNKNOWN', code: '00', matched: false };

  // Handle Amazon format like "37-Andhra Pradesh" or "07-Delhi"
  let explicitCode = null;
  const codeMatch = str.match(/^(\d{2})\s*[-:]\s*(.+)$/);
  if (codeMatch) {
    explicitCode = codeMatch[1];
    str = codeMatch[2].trim();
  }

  let clean = str
    .toUpperCase()
    .replace(/\s+/g, ' ')
    .replace(/\s*&\s*/g, ' & ')
    .trim();

  if (STATE_ALIASES[clean]) {
    clean = STATE_ALIASES[clean];
  } else {
    const withAnd = clean.replace(/&/g, 'AND').replace(/\s+/g, ' ').trim();
    if (STATE_NAME_TO_CODE[withAnd]) {
      clean = withAnd;
    } else if (STATE_ALIASES[withAnd]) {
      clean = STATE_ALIASES[withAnd];
    }
  }

  // Handle legacy AP code 28 -> 37
  if (clean === 'ANDHRA PRADESH') {
    return { name: 'ANDHRA PRADESH', code: '37', matched: true };
  }

  if (STATE_NAME_TO_CODE[clean]) {
    return { name: clean, code: STATE_NAME_TO_CODE[clean], matched: true };
  }

  if (explicitCode && CODE_TO_STATE_NAME[explicitCode]) {
    const name = CODE_TO_STATE_NAME[explicitCode];
    const finalCode = explicitCode === '28' ? '37' : explicitCode;
    return { name, code: finalCode, matched: true };
  }

  return { name: clean, code: explicitCode || '00', matched: false };
}

export function formatPosLabel(code, name) {
  const title = name
    .toLowerCase()
    .split(' ')
    .map((w) => (w === 'and' || w === 'of' ? w : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(' ');
  return code && code !== '00' ? `${code}-${title}` : title;
}

export function getMonthName(monthNum) {
  const names = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  const idx = Number(monthNum) - 1;
  return names[idx] || '';
}

export function parseMonthYearFromFilename(filename = '') {
  const upper = filename.toUpperCase();
  const months = {
    JANUARY: 1, JAN: 1,
    FEBRUARY: 2, FEB: 2,
    MARCH: 3, MAR: 3,
    APRIL: 4, APR: 4,
    MAY: 5,
    JUNE: 6, JUN: 6,
    JULY: 7, JUL: 7,
    AUGUST: 8, AUG: 8,
    SEPTEMBER: 9, SEP: 9, SEPT: 9,
    OCTOBER: 10, OCT: 10,
    NOVEMBER: 11, NOV: 11,
    DECEMBER: 12, DEC: 12,
  };
  const mRegex = /(JANUARY|FEBRUARY|MARCH|APRIL|MAY|JUNE|JULY|AUGUST|SEPTEMBER|SEPT|OCTOBER|NOVEMBER|DECEMBER|JAN|FEB|MAR|APR|JUN|JUL|AUG|SEP|OCT|NOV|DEC)[^0-9A-Z]{0,3}(20\d{2})/;
  const m = upper.match(mRegex);
  if (m) return { month: months[m[1]], year: Number(m[2]) };

  const numeric = upper.match(/(\d{1,2})[_\-.](20\d{2})/);
  if (numeric && Number(numeric[1]) >= 1 && Number(numeric[1]) <= 12) {
    return { month: Number(numeric[1]), year: Number(numeric[2]) };
  }
  return null;
}

export function getStateCodeFromGstin(gstin = '') {
  const clean = String(gstin).trim().toUpperCase();
  if (/^\d{2}/.test(clean)) {
    const code = clean.slice(0, 2);
    return code === '28' ? '37' : code;
  }
  return '33';
}
