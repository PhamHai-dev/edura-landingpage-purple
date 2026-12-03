const SHEET_ID = '1GiO6ngD4Wi-nnt7VxsQ2PFltUs55RqecCrnMBmoK8TU';
const TAB_ID = 0;
const LEAD_ID_HEADER = '_ID đăng ký';
const HEADERS = [
  'Mã tracking', 'Họ và tên', 'Trình độ tiếng Nhật', 'Số zalo', 'Link facebook',
  'Email', 'Số điện thoại', 'Nơi ở', 'Thời gian đăng ký', 'UTM Source', 'UTM Medium',
  'UTM Campaign', 'UTM Content', 'UTM Term', LEAD_ID_HEADER
];

function installKaiwaSync() {
  syncKaiwaLeads();
  const installed = ScriptApp.getProjectTriggers().some(trigger => trigger.getHandlerFunction() === 'syncKaiwaLeads');
  if (!installed) ScriptApp.newTrigger('syncKaiwaLeads').timeBased().everyMinutes(1).create();
}

function syncKaiwaLeads() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(0)) return;
  try {
    const props = PropertiesService.getScriptProperties();
    const endpoint = (props.getProperty('KAIWA_SYNC_URL') || '').trim();
    const secret = (props.getProperty('KAIWA_SYNC_SECRET') || '').trim();
    if (!/^https:\/\/[^/?#]+\/api\/sheet-leads$/.test(endpoint) || !secret) {
      throw new Error('Set KAIWA_SYNC_URL and KAIWA_SYNC_SECRET in Script properties.');
    }
    const headers = { Authorization: 'Bearer ' + secret };
    const { leads } = fetchSync(endpoint, { headers });
    if (!Array.isArray(leads)) throw new Error('Invalid Kaiwa sync response.');
    if (leads.length === 0) return;

    const sheet = SpreadsheetApp.openById(SHEET_ID).getSheetById(TAB_ID);
    if (!sheet) throw new Error('The target Google Sheets tab (gid=0) is missing.');
    const columns = syncColumns(sheet);
    const idIndex = columns.get(LEAD_ID_HEADER.toLowerCase());
    const lastRow = sheet.getLastRow();
    const existingIds = new Set(lastRow > 1
      ? sheet.getRange(2, idIndex + 1, lastRow - 1, 1).getDisplayValues().map(row => row[0])
      : []);
    const width = sheet.getLastColumn();
    const newRows = leads.filter(lead => !existingIds.has(lead.id)).map(lead => sheetRow(lead, columns, width));
    if (newRows.length) {
      if (lastRow + newRows.length > sheet.getMaxRows()) {
        sheet.insertRowsAfter(sheet.getMaxRows(), lastRow + newRows.length - sheet.getMaxRows());
      }
      const range = sheet.getRange(lastRow + 1, 1, newRows.length, width);
      range.setNumberFormat('@');
      range.setValues(newRows);
      SpreadsheetApp.flush();
    }
    fetchSync(endpoint, {
      method: 'post',
      headers,
      contentType: 'application/json',
      payload: JSON.stringify({ ids: leads.map(lead => lead.id) })
    });
  } finally {
    lock.releaseLock();
  }
}

function fetchSync(endpoint, options) {
  const response = UrlFetchApp.fetch(endpoint, { ...options, followRedirects: false, muteHttpExceptions: true });
  if (response.getResponseCode() !== 200) {
    throw new Error('Kaiwa sync API returned HTTP ' + response.getResponseCode());
  }
  return JSON.parse(response.getContentText());
}

function syncColumns(sheet) {
  const lastColumn = sheet.getLastColumn();
  const existing = lastColumn ? sheet.getRange(1, 1, 1, lastColumn).getDisplayValues()[0] : [];
  const columns = new Map();
  existing.forEach((text, index) => {
    const key = text.trim().toLowerCase();
    if (key && !columns.has(key)) columns.set(key, index);
  });
  const missing = HEADERS.filter(header => !columns.has(header.toLowerCase()));
  if (missing.length) {
    const needed = lastColumn + missing.length - sheet.getMaxColumns();
    if (needed > 0) sheet.insertColumnsAfter(sheet.getMaxColumns(), needed);
    sheet.getRange(1, lastColumn + 1, 1, missing.length).setValues([missing]);
    missing.forEach((header, index) => columns.set(header.toLowerCase(), lastColumn + index));
  }
  return columns;
}

function sheetRow(lead, columns, width) {
  const row = Array(width).fill('');
  const values = {
    'Mã tracking': lead.koc_code,
    'Họ và tên': lead.name,
    'Số zalo': lead.zalo_line,
    'Link facebook': lead.facebook_url,
    'Email': lead.email,
    'Số điện thoại': lead.phone,
    'Nơi ở': lead.residence === 'JP' ? 'Nhật Bản' : 'Việt Nam',
    'Thời gian đăng ký': Utilities.formatDate(new Date(lead.created_at), 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd HH:mm:ss'),
    'UTM Source': lead.utm_source,
    'UTM Medium': lead.utm_medium,
    'UTM Campaign': lead.utm_campaign,
    'UTM Content': lead.utm_content,
    'UTM Term': lead.utm_term,
    [LEAD_ID_HEADER]: lead.id
  };
  for (const [header, value] of Object.entries(values)) {
    const text = String(value ?? '');
    row[columns.get(header.toLowerCase())] = /^[\s\u0000-\u001f]*[=+\-@]/.test(text) ? "'" + text : text;
  }
  return row;
}
