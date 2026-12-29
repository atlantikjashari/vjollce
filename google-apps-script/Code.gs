/**
 * @OnlyCurrentDoc
 * Vjollce: merr porositë nga website-i, i shkruan në këtë tabelë dhe dërgon email.
 *
 * Fjalëkalimi vetë ruhet vetëm në Cloudflare (SHEETS_SECRET). Këtu është vetëm gjurma e tij
 * SHA-256, prandaj kush e sheh tabelën ose këtë kod nuk mund të dërgojë porosi të rreme.
 */
const SECRET_SHA256 = '68c72f6ab180905ae7d836a154fd32a2922488c29262a301d785766110017a79';
const NOTIFY = 'deniraberveniku@gmail.com';
const SHEET_NAME = 'Porositë';
const TIMEZONE = 'Europe/Belgrade';
const HEADERS = ['Nr.', 'Data', 'Statusi', 'Emri', 'Telefoni', 'Emaili', 'Komuna', 'Adresa', 'Porosia', 'Copë', 'Totali (€)', 'Shënim'];
const STATUSES = ['E re', 'Konfirmuar', 'Dërguar', 'Dorëzuar', 'Anuluar'];

/** Ekzekutoje një herë: e rregullon tabelën, e ndan me NOTIFY dhe dërgon një email prove. */
function setup() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  book.rename('Vjollce: porositë');
  book.setSpreadsheetTimeZone(TIMEZONE);
  const sheet = getSheet_();
  sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS])
    .setFontWeight('bold').setFontColor('#ffffff').setBackground('#2b1e3f').setVerticalAlignment('middle');
  sheet.setFrozenRows(1);
  sheet.setRowHeight(1, 36);
  [80, 135, 110, 170, 140, 210, 120, 240, 300, 60, 90, 240].forEach((w, i) => sheet.setColumnWidth(i + 1, w));
  const rows = sheet.getMaxRows() - 1;
  sheet.getRange(2, 1, rows, HEADERS.length).setVerticalAlignment('top').setWrap(true);
  sheet.getRange(2, 2, rows, 1).setNumberFormat('dd.mm.yyyy hh:mm');
  sheet.getRange(2, 11, rows, 1).setNumberFormat('0.00');
  const status = sheet.getRange(2, 3, rows, 1);
  status.setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(STATUSES, true).build());
  const color = (text, bg) => SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(text).setBackground(bg).setRanges([status]).build();
  sheet.setConditionalFormatRules([
    color('E re', '#ffd66b'), color('Konfirmuar', '#e6dcfc'), color('Dërguar', '#c9b4f8'), color('Dorëzuar', '#cfe9dd'), color('Anuluar', '#e4e1ea'),
  ]);
  if (NOTIFY !== Session.getEffectiveUser().getEmail()) book.addEditor(NOTIFY);
  MailApp.sendEmail({
    to: NOTIFY, name: 'Vjollce', subject: 'Vjollce: njoftimet për porosi janë gati',
    body: 'Prej tash, sa herë që dikush porosit, vjen një email si ky.\n\nTabela e porosive: ' + book.getUrl(),
  });
}

function doPost(e) {
  let order;
  try {
    order = JSON.parse(e.postData.contents);
  } catch (err) {
    return reply_({ ok: false, error: 'bad json' });
  }
  if (sha256_(order.secret) !== SECRET_SHA256) return reply_({ ok: false, error: 'forbidden' });

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  let row;
  try {
    const sheet = getSheet_();
    const last = sheet.getLastRow();
    if (last > 1 && sheet.getRange(2, 1, last - 1, 1).getValues().some((r) => r[0] === order.number)) {
      return reply_({ ok: true, duplicate: true });
    }
    row = last + 1;
    sheet.getRange(row, 1, 1, HEADERS.length).setValues([[
      order.number, new Date(order.createdAt), 'E re', text_(order.name), text_(order.phone), text_(order.email), text_(order.city), text_(order.address),
      order.lines.map(line_).join('\n'), order.lines.reduce((n, l) => n + l.qty, 0), order.total === null ? '' : order.total, text_(order.note),
    ]]);
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }

  // Rreshti është ruajtur. Nëse emaili dështon, porosia nuk humb.
  try {
    notify_(order, row);
  } catch (err) {
    console.error('email failed for ' + order.number + ': ' + err);
  }
  return reply_({ ok: true });
}

function doGet() {
  return reply_({ ok: true, service: 'vjollce-porosite' });
}

function notify_(o, row) {
  const url = SpreadsheetApp.getActiveSpreadsheet().getUrl() + '#gid=' + getSheet_().getSheetId() + '&range=A' + row;
  const facts = [['Emri', o.name], ['Telefoni', o.phone], ['Emaili', o.email], ['Adresa', o.address + ', ' + o.city]];
  if (o.total !== null) facts.push(['Totali', o.total + ' €']);
  if (o.note) facts.push(['Shënim', o.note]);
  const items = o.lines.map(line_);
  MailApp.sendEmail({
    to: NOTIFY,
    name: 'Vjollce',
    replyTo: o.email,
    subject: 'Porosi e re ' + o.number + ': ' + o.name + ', ' + o.city,
    body: 'Porosi e re ' + o.number + '\n\n' + items.join('\n') + '\n\n' + facts.map((f) => f[0] + ': ' + f[1]).join('\n') + '\n\nShiko tabelën: ' + url,
    htmlBody:
      '<div style="font-family:Figtree,Arial,sans-serif;color:#2b1e3f;max-width:520px;margin:0 auto;padding:8px">' +
      '<h1 style="font-size:26px;line-height:1.2;margin:16px 0 18px">Porosi e re ' + esc_(o.number) + '</h1>' +
      '<div style="background:#e6dcfc;border-radius:18px;padding:18px 22px;font-size:17px;line-height:1.6">' + items.map(esc_).join('<br>') + '</div>' +
      '<table style="width:100%;border-collapse:collapse;margin:18px 0;font-size:16px">' +
      facts.map((f) => '<tr><td style="padding:10px 16px 10px 0;border-bottom:1px solid #ddd2f4;font-weight:bold;vertical-align:top;white-space:nowrap">' + f[0] +
        '</td><td style="padding:10px 0;border-bottom:1px solid #ddd2f4">' + esc_(f[1]) + '</td></tr>').join('') +
      '</table>' +
      '<p style="margin:24px 0"><a href="' + url + '" style="background:#2b1e3f;color:#ffffff;text-decoration:none;font-weight:bold;padding:15px 28px;border-radius:99px;display:inline-block">Shiko tabelën</a></p>' +
      '<p style="font-size:14px;color:#5f5378">Përgjigju këtij emaili për t’i shkruar klientit.</p></div>',
  });
}

function sha256_(v) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(v || ''), Utilities.Charset.UTF_8)
    .map((b) => ((b + 256) % 256).toString(16).padStart(2, '0')).join('');
}
function getSheet_() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  return book.getSheetByName(SHEET_NAME) || book.insertSheet(SHEET_NAME, 0);
}
function line_(l) {
  return l.qty + ' × ' + l.product + ', ' + l.size.toLowerCase() + (l.price === null ? '' : ' (' + l.price + ' €)');
}
/** Pa këtë, "+383…" ose "=…" do të lexoheshin si formula. */
function text_(v) {
  const s = String(v || '');
  return /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
}
function esc_(v) {
  return String(v).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
}
function reply_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
