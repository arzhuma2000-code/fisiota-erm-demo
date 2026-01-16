/**
 * ERM FISIOTA BACKEND - V5.0 (SaaS Licensing System)
 * 
 * FITUR BARU V5:
 * 1. License Manager: Generator Lisensi Otomatis (Trial, Bulanan, Tahunan).
 * 2. License API: Validasi lisensi dari Frontend (Lock Screen).
 * 3. Menu Admin: Sidebar khusus untuk membuat lisensi tanpa coding.
 */

// --- 1. KONFIGURASI DASAR ---
const SHEET_ID = ""; // IKLASKAN KOSONG
const TIMEZONE = "Asia/Jakarta";

const SHEET_NAMES = {
    PATIENTS: "Patients",
    ASSESSMENTS: "Assessments",
    APPOINTMENTS: "Appointments",
    CONFIG: "Config",
    LICENSES: "Licenses" // BARU: TEMPAT PENYIMPANAN LISENSI
};

const HEADERS = {
    PATIENTS: ['id', 'name', 'category', 'gender', 'dob', 'phone', 'job', 'diagnosis', 'quota', 'defaultFee'],
    ASSESSMENTS: ['id', 'patientId', 'date', 'diagnosis', 'icd', 'icf_codes', 'custom_assessment', 'vas', 'fee', 'b', 's', 'd_act', 'd_part', 'obj', 'intervention', 'eval', 'plan', 'templateDefaults', 'bodyChart', 'pain_points'],
    APPOINTMENTS: ['id', 'patientId', 'date', 'time', 'therapistId', 'notes', 'groupId', 'fee'],
    CONFIG: ['key', 'value', 'updated_at'],
    LICENSES: ['key', 'plan_name', 'client_name', 'created_at', 'expires_at', 'status'] // BARU
};

// --- 2. MENU & SIDEBAR (FITUR BARU) ---

function onOpen() {
    SpreadsheetApp.getUi()
        .createMenu('FISIOTA Admin')
        .addItem('🔐 Open License Manager', 'showLicenseSidebar')
        .addToUi();
}

function showLicenseSidebar() {
    const html = HtmlService.createHtmlOutput(getSidebarHtml())
        .setTitle('License Manager')
        .setWidth(300);
    SpreadsheetApp.getUi().showSidebar(html);
}

// Fungsi yang dipanggil dari Sidebar (Client Side Google Sheet)
function generateNewLicense(clientName, durationType) {
    const ss = getSpreadsheet();
    const sheet = getOrInsertSheet(ss, SHEET_NAMES.LICENSES, HEADERS.LICENSES);

    // Hitung Expired Date
    const now = new Date();
    let expireDate = new Date();
    let planName = "";

    if (durationType === '5mins') {
        expireDate.setMinutes(now.getMinutes() + 5);
        planName = "Trial 5 Menit (Cepat)";
    } else if (durationType === '1hour') {
        expireDate.setHours(now.getHours() + 1);
        planName = "Trial 1 Jam (Test)";
    } else if (durationType === '7days') {
        expireDate.setDate(now.getDate() + 7);
        planName = "Trial 7 Hari";
    } else if (durationType === '30days') {
        expireDate.setMonth(now.getMonth() + 1);
        planName = "Bulanan (30 Hari)";
    } else if (durationType === '3months') {
        expireDate.setMonth(now.getMonth() + 3);
        planName = "Triwulan (3 Bulan)";
    } else if (durationType === '1year') {
        expireDate.setFullYear(now.getFullYear() + 1);
        planName = "Tahunan (1 Tahun)";
    } else if (durationType === 'lifetime') {
        expireDate.setFullYear(now.getFullYear() + 100);
        planName = "Lifetime";
    }

    // Generate Key Unik (Format: FISIO-XXXX-XXXX)
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // No I, O, 1, 0 to avoid confusion
    let code = "";
    for (let i = 0; i < 8; i++) code += chars.charAt(Math.floor(Math.random() * chars.length));
    const key = `FISIO-${code.substring(0, 4)}-${code.substring(4, 8)}`;

    // Simpan ke Sheet (Format Full DateTime agar presisi)
    sheet.appendRow([
        key,
        planName,
        clientName,
        Utilities.formatDate(now, TIMEZONE, "yyyy-MM-dd HH:mm:ss"),
        Utilities.formatDate(expireDate, TIMEZONE, "yyyy-MM-dd HH:mm:ss"), // FIXED: Include Time
        "ACTIVE"
    ]);

    return {
        success: true,
        key: key,
        plan: planName,
        expiry: Utilities.formatDate(expireDate, TIMEZONE, "dd MMM yyyy HH:mm"),
        expiry_iso: Utilities.formatDate(expireDate, TIMEZONE, "yyyy-MM-dd'T'HH:mm:ss")
    };
}

// --- 3. WEB APP HANDLERS (API) ---

function doGet(e) {
    const action = e.parameter.action || "pull";
    const ss = getSpreadsheet();

    // ACTION: CHECK LICENSE (GET Method - CORS Friendly)
    if (action === "check_license") {
        const key = e.parameter.key;
        const result = verifyLicense(ss, key);
        return createJSONOutput(result);
    }

    if (action === "pull") {
        return createJSONOutput({
            patients: getDataFromSheet(ss, SHEET_NAMES.PATIENTS),
            assessments: getDataFromSheet(ss, SHEET_NAMES.ASSESSMENTS),
            appointments: getDataFromSheet(ss, SHEET_NAMES.APPOINTMENTS),
            config: getDataFromSheet(ss, SHEET_NAMES.CONFIG)
        });
    }
    return createJSONOutput({ status: "ready", message: "FISIOTA Backend V5.0 Ready" });
}

function doPost(e) {
    const lock = LockService.getScriptLock();
    if (lock.tryLock(10000)) {
        try {
            const ss = getSpreadsheet();
            let data;
            try { data = JSON.parse(e.postData.contents); } catch (err) { return createJSONOutput({ status: "error", message: "Invalid JSON" }); }

            // === ACTION: CHECK LICENSE (BARU) ===
            if (data.action === 'check_license') {
                const result = verifyLicense(ss, data.key);
                return createJSONOutput(result);
            }

            // ACTION: SAVE CONFIG
            if (data.action === 'save_config') {
                if (data.config) updateConfigSheet(ss, data.config);
                return createJSONOutput({ status: "success" });
            }

            // ACTION: PUSH DATA
            if (data.action === "push") {
                if (data.patients) saveDataFixed(ss, SHEET_NAMES.PATIENTS, data.patients, HEADERS.PATIENTS);
                if (data.assessments) saveDataFixed(ss, SHEET_NAMES.ASSESSMENTS, data.assessments, HEADERS.ASSESSMENTS);
                if (data.appointments) saveDataFixed(ss, SHEET_NAMES.APPOINTMENTS, data.appointments, HEADERS.APPOINTMENTS);
                if (data.config) updateConfigSheet(ss, data.config);
                return createJSONOutput({ status: "success" });
            }

            // ACTION: OTP (Reset Password)
            if (data.action === 'log_reset') return createJSONOutput({ status: "success" });

            // ACTION: SEND NOTIFICATION (Relay)
            if (data.action === 'send_notif') {
                const config = getConfigMap(ss);
                const results = { telegram: false, email: false };

                // 1. TELEGRAM
                if (data.type === 'telegram' || data.type === 'all') {
                    if (config.get('TG_BOT_TOKEN') && config.get('TG_CHAT_ID')) {
                        results.telegram = sendTelegram(config.get('TG_BOT_TOKEN'), config.get('TG_CHAT_ID'), data.message);
                    } else {
                        results.telegram_error = "Token/ChatID Missing";
                    }
                }

                // 2. EMAIL
                if (data.type === 'email' || data.type === 'all') {
                    if (config.get('EMAIL_RECEIVER')) {
                        results.email = sendEmail(config.get('EMAIL_RECEIVER'), data.subject || "ERM Notification", data.message, config.get('EMAIL_SENDER'));
                    } else {
                        results.email_error = "Receiver Email Missing";
                    }
                }

                return createJSONOutput({ status: "success", details: results });
            }

            return createJSONOutput({ status: "error", message: "Unknown action" });

        } catch (err) {
            return createJSONOutput({ status: "error", message: err.toString() });
        } finally {
            lock.releaseLock();
        }
    }
    return createJSONOutput({ status: "error", message: "Server busy" });
}

// --- 3.1 NOTIFICATION HELPERS ---

function getConfigMap(ss) {
    const sheet = ss.getSheetByName(SHEET_NAMES.CONFIG);
    const map = new Map();
    if (!sheet) return map;
    const data = sheet.getDataRange().getValues().slice(1); // Skip header
    data.forEach(row => map.set(row[0], row[1]));
    return map;
}

function sendTelegram(token, chatId, text) {
    try {
        const url = `https://api.telegram.org/bot${token}/sendMessage`;
        const payload = {
            chat_id: chatId,
            text: text,
            parse_mode: 'Markdown'
        };
        UrlFetchApp.fetch(url, {
            method: 'post',
            contentType: 'application/json',
            payload: JSON.stringify(payload)
        });
        return true;
    } catch (e) {
        Logger.log("TG Error: " + e.toString());
        return false;
    }
}

function sendEmail(to, subject, body, fromAlias) {
    try {
        const options = {};
        if (fromAlias) options.name = fromAlias; // Set Display Name
        // Note: 'from' alias must be verified in Gmail settings, otherwise ignored.

        MailApp.sendEmail({
            to: to,
            subject: subject,
            body: body,
            name: fromAlias || "FISIOTA System"
        });
        return true;
    } catch (e) {
        Logger.log("Email Error: " + e.toString());
        return false;
    }
}

// --- 4. LICENSE LOGIC (CORE) ---

function verifyLicense(ss, keyInput) {
    const sheet = getOrInsertSheet(ss, SHEET_NAMES.LICENSES, HEADERS.LICENSES);
    const data = sheet.getDataRange().getValues();

    // Cari Key (Skip Header)
    let found = null;
    let foundRow = -1;

    // Kolom A = Key, E = Expires, F = Status
    for (let i = 1; i < data.length; i++) {
        if (data[i][0] === keyInput) {
            found = {
                plan: data[i][1],
                client: data[i][2],
                expires: data[i][4],
                status: data[i][5]
            };
            foundRow = i + 1;
            break;
        }
    }

    if (!found) return { valid: false, message: "Kode Lisensi tidak ditemukan." };
    if (found.status !== 'ACTIVE') return { valid: false, message: "Lisensi ini dinonaktifkan (SUSPENDED)." };

    // Cek Tanggal (STRICT TIME CHECK)
    const now = new Date();
    // Parse expiry date string (from sheet)
    let expDate = new Date(found.expires);

    // NOTE: Tidak ada reset jam lagi agar support Trial 5 Menit / 1 Jam presisi.

    if (now > expDate) {
        // Auto update status to EXPIRED
        sheet.getRange(foundRow, 6).setValue("EXPIRED");
        return { valid: false, message: "Masa aktif lisensi telah habis." };
    }

    return {
        valid: true,
        message: "Lisensi Aktif",
        plan: found.plan,
        client: found.client,
        expires: Utilities.formatDate(expDate, TIMEZONE, "dd MMM yyyy HH:mm"),
        expires_iso: Utilities.formatDate(expDate, TIMEZONE, "yyyy-MM-dd'T'HH:mm:ss") // Added ISO
    };
}

// --- 4.1. AUTO CLEANUP (TRIGGER) ---
function cleanupExpiredLicenses() {
    const ss = getSpreadsheet();
    const sheet = getOrInsertSheet(ss, SHEET_NAMES.LICENSES, HEADERS.LICENSES);
    const data = sheet.getDataRange().getValues();
    const now = new Date();

    // Loop rows (Skip Header)
    for (let i = 1; i < data.length; i++) {
        const status = data[i][5]; // Col F
        const expiryStr = data[i][4]; // Col E

        if (status === 'ACTIVE' && expiryStr) {
            const expDate = new Date(expiryStr);
            if (now > expDate) {
                // Mark as Expired
                sheet.getRange(i + 1, 6).setValue("EXPIRED");
                Logger.log(`License ${data[i][0]} expired at ${expiryStr}. Status updated.`);
            }
        }
    }
}

// --- 5. HELPER FUNCTIONS ---

function getSpreadsheet() { return SHEET_ID ? SpreadsheetApp.openById(SHEET_ID) : SpreadsheetApp.getActiveSpreadsheet(); }

function getOrInsertSheet(ss, name, headers) {
    let sheet = ss.getSheetByName(name);
    if (!sheet) {
        sheet = ss.insertSheet(name);
        sheet.appendRow(headers);
        sheet.getRange(1, 1, 1, headers.length).setFontWeight("bold").setBackground("#dbeafe");
    }
    return sheet;
}

function getDataFromSheet(ss, sheetName) {
    const sheet = ss.getSheetByName(sheetName);
    if (!sheet) return [];
    const rows = sheet.getDataRange().getValues();
    if (rows.length < 2) return [];
    const headers = rows[0];
    const data = rows.slice(1);
    return data.map(row => {
        let obj = {};
        headers.forEach((h, i) => {
            let val = row[i];
            if (h === 'date' || h === 'dob') val = (val instanceof Date) ? Utilities.formatDate(val, TIMEZONE, "yyyy-MM-dd") : val;
            obj[h] = val;
        });
        return obj;
    });
}

function saveDataFixed(ss, name, data, headers) {
    let sheet = getOrInsertSheet(ss, name, headers);
    if (sheet.getLastRow() > 1) sheet.getRange(2, 1, sheet.getLastRow() - 1, sheet.getLastColumn()).clearContent();
    if (!data || data.length === 0) return;
    const rows = data.map(item => headers.map(k => {
        let v = item[k];
        return (typeof v === 'object') ? JSON.stringify(v) : (v || "");
    }));
    sheet.getRange(2, 1, rows.length, headers.length).setNumberFormat("@").setValues(rows);
}

function updateConfigSheet(ss, configData) {
    let sheet = getOrInsertSheet(ss, SHEET_NAMES.CONFIG, HEADERS.CONFIG);
    const map = new Map();
    sheet.getDataRange().getValues().slice(1).forEach((r, i) => map.set(r[0], i + 2));

    configData.forEach(c => {
        const time = new Date();
        if (map.has(c.key)) {
            const row = map.get(c.key);
            sheet.getRange(row, 2).setValue(c.value);
            sheet.getRange(row, 3).setValue(time);
        } else {
            sheet.appendRow([c.key, c.value, time]);
        }
    });
}

function createJSONOutput(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }

// --- 6. HTML SIDEBAR CONTENT ---
function getSidebarHtml() {
    return `
    <!DOCTYPE html>
    <html>
      <head>
        <base target="_top">
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;700&display=swap" rel="stylesheet">
        <style>
          body { font-family: 'Inter', sans-serif; padding: 15px; color: #333; }
          h3 { margin-top: 0; color: #2563eb; }
          .form-group { margin-bottom: 15px; }
          label { display: block; font-size: 12px; margin-bottom: 5px; font-weight: bold; color: #64748b; }
          input, select { width: 100%; padding: 8px; border: 1px solid #cbd5e1; border-radius: 6px; box-sizing: border-box; }
          button { background: #2563eb; color: white; border: none; padding: 10px; width: 100%; border-radius: 6px; font-weight: bold; cursor: pointer; }
          button:hover { background: #1d4ed8; }
          #result { margin-top: 20px; padding: 15px; background: #eff6ff; border-radius: 8px; border: 1px solid #bfdbfe; display: none; }
          .key-display { font-family: monospace; font-size: 18px; font-weight: bold; text-align: center; margin: 10px 0; color: #1e3a8a; letter-spacing: 2px; }
        </style>
      </head>
      <body>
        <h3>🔑 License Generator</h3>
        <div class="form-group">
          <label>Nama Klien / Klinik</label>
          <input type="text" id="client" placeholder="Contoh: Klinik Sehat">
        </div>
        <div class="form-group">
          <label>Durasi Paket</label>
          <select id="duration">
            <option value="5mins">Trial 5 Menit (Cepat)</option>
            <option value="1hour">Trial 1 Jam (Test)</option>
            <option value="7days">Trial 7 Hari</option>
            <option value="30days">Bulanan (30 Hari)</option>
            <option value="3months">Triwulan (3 Bulan)</option>
            <option value="1year">Tahunan (1 Tahun)</option>
            <option value="lifetime">Lifetime (Selamanya)</option>
          </select>
        </div>
        <button onclick="generate()">Generata Code</button>
        
        <div id="result">
          <div style="font-size:11px; text-align:center; color:#64748b; margin-bottom:5px;">LICENSE KEY:</div>
          <div id="key-out" class="key-display">...</div>
          <div style="font-size:11px; color:#64748b;">Plan: <b id="plan-out">-</b></div>
          <div style="font-size:11px; color:#64748b;">Expired: <b id="exp-out">-</b></div>
          <div style="font-size:10px; color:#94a3b8; margin-top:10px; text-align:center;">Copy kode diatas dan berikan ke klien.</div>
        </div>

        <script>
          function generate() {
            const client = document.getElementById('client').value;
            const duration = document.getElementById('duration').value;
            const btn = document.querySelector('button');
            
            if(!client) { alert("Nama Klien wajib diisi!"); return; }
            
            btn.innerText = "Memproses...";
            btn.disabled = true;
            
            google.script.run
              .withSuccessHandler(onSuccess)
              .withFailureHandler(onFail)
              .generateNewLicense(client, duration);
          }
          
          function onSuccess(res) {
            document.getElementById('result').style.display = 'block';
            document.getElementById('key-out').innerText = res.key;
            document.getElementById('plan-out').innerText = res.plan;
            document.getElementById('exp-out').innerText = res.expiry;
            document.querySelector('button').innerText = "Generata Code";
            document.querySelector('button').disabled = false;
          }
          
          function onFail(err) {
            alert("Error: " + err);
            document.querySelector('button').innerText = "Generata Code";
            document.querySelector('button').disabled = false;
          }
        </script>
      </body>
    </html>
    `;
}
