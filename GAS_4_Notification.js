/**
 * ERM FISIOTA BACKEND - V5.0 (MODULAR)
 * FILE: 4_Notification.gs
 * Deskrpsi: Helper untuk Telegram dan Email.
 */

function getConfigMap(ss) {
    const sheet = ss.getSheetByName(SHEET_NAMES.CONFIG);
    const map = new Map();
    if (!sheet) return map;
    const data = sheet.getDataRange().getValues().slice(1); // Skip header (Row 1)

    // Debug: Log what config keys are found
    const foundKeys = [];
    data.forEach(row => {
        if (row[0]) {
            map.set(row[0], row[1]);
            foundKeys.push(row[0]);
        }
    });
    Logger.log(`   -> Config Loaded Keys: ${foundKeys.join(', ')}`);
    return map;
}

// 🔑 CENTRAL BOT TOKEN (Opsional: Isi jika ingin pakai 1 Bot untuk semua klien)
// Klien cukup input ChatID saja.
const GLOBAL_BOT_TOKEN = "8523631937:AAHQLhf6E_9uJd4Y9hwfWmQ1xqFWkqGrHpw";

function sendTelegram(token, chatId, text) {
    // Priority: Client Token > Global Token
    const finalToken = token || GLOBAL_BOT_TOKEN;

    if (!finalToken || finalToken.includes("GANTI")) {
        Logger.log("TG Error: No Token Available");
        return false;
    }

    Logger.log(`[sendTelegram] Sending to ${chatId}. Text length: ${text ? text.length : 'EMPTY'}`);
    if (!text) { Logger.log("TG Error: Text is empty/null!"); return false; }

    try {
        const url = `https://api.telegram.org/bot${finalToken}/sendMessage`;
        const payload = {
            chat_id: chatId,
            text: text
            // parse_mode removed temporarily for debugging, added markdown support
            , parse_mode: 'Markdown'
        };

        Logger.log(`[sendTelegram] Payload: ${JSON.stringify(payload)}`);

        const response = UrlFetchApp.fetch(url, {
            method: 'post',
            contentType: 'application/json',
            payload: JSON.stringify(payload),
            muteHttpExceptions: true // Enable to see full error
        });

        const resCode = response.getResponseCode();
        const resBody = response.getContentText();
        Logger.log(`[sendTelegram] Response ${resCode}: ${resBody}`);

        return resCode === 200;
    } catch (e) {
        Logger.log("TG Error: " + e.toString());
        return false;
    }
}

function sendEmail(to, subject, body, fromAlias) {
    try {
        const options = {};
        if (fromAlias) options.name = fromAlias; // Set Display Name

        MailApp.sendEmail({
            to: to,
            subject: subject,
            htmlBody: body, // Fixed: Use htmlBody to render HTML tags
            name: fromAlias || "FISIOTA System"
        });
        return true;
    } catch (e) {
        Logger.log("Email Error: " + e.toString());
        return false;
    }
}

// ⏰ CRON JOB: Send Daily Reminders
function sendDailyReminders() {
    Logger.log("🚀 START: Sending Daily Reminders...");
    const ssAdmin = SpreadsheetApp.getActiveSpreadsheet(); // Admin Sheet
    const licenseSheet = ssAdmin.getSheetByName(SHEET_NAMES.LICENSES);
    if (!licenseSheet) { Logger.log("❌ Error: License Sheet not found"); return; }

    const licenses = licenseSheet.getDataRange().getValues().slice(1);
    Logger.log(`Found ${licenses.length} licenses in database.`);

    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = Utilities.formatDate(tomorrow, TIMEZONE, "yyyy-MM-dd");
    Logger.log(`📅 Checking scheduling for Date: ${tomorrowStr}`);

    licenses.forEach(lic => {
        const key = lic[0];
        const status = lic[5];
        const sheetId = lic[6];

        Logger.log(`👉 Checking License: ${key} | Status: ${status} | SheetID: ${sheetId ? 'Present' : 'MISSING'}`);

        // Skip if not active or no sheet ID
        if (status !== 'ACTIVE') { Logger.log("   -> Skipped (Not Active)"); return; }
        if (!sheetId) { Logger.log("   -> Skipped (No Sheet ID Linked. User needs to Re-Connect/Verify License)"); return; }

        try {
            Logger.log(`   -> Opening Sheet ID: ${sheetId}...`);
            const ssClient = SpreadsheetApp.openById(sheetId);
            const clientConfig = getConfigMap(ssClient);

            // Check Telegram Config
            const tgToken = clientConfig.get('TELEGRAM_TOKEN');
            const tgChatId = clientConfig.get('TELEGRAM_CHAT_ID');
            Logger.log(`   -> Config: ChatID=${tgChatId || 'None'} | Token=${tgToken || 'Assuming Global'}`);

            // 1. Get Appointments
            const apptData = getDataFromSheet(ssClient, SHEET_NAMES.APPOINTMENTS);

            // 2. Get Patients (For Name, Phone, Diagnosis)
            const patientData = getDataFromSheet(ssClient, SHEET_NAMES.PATIENTS);
            const patientMap = new Map();
            patientData.forEach(p => patientMap.set(p.id, p));

            const tomorrowAppts = apptData.filter(a => {
                const aDate = (a.date instanceof Date) ? Utilities.formatDate(a.date, TIMEZONE, "yyyy-MM-dd") : a.date;
                return aDate === tomorrowStr;
            });

            Logger.log(`   -> Found ${tomorrowAppts.length} appointments for tomorrow.`);

            if (tomorrowAppts.length > 0) {
                // Helper: Format Date Indo
                const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
                const months = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
                const d = new Date(tomorrowStr);
                const dateIndo = `${days[d.getDay()]}, ${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;

                // --- BUILD TELEGRAM MESSAGE ---
                // Header
                let msg = `☀️ *JADWAL TERAPI BESOK* ☀️\n🗓️ ${dateIndo}\n👥 Total: ${tomorrowAppts.length} Pasien\n\n`;

                // Build Items
                tomorrowAppts.forEach((a, index) => {
                    const p = patientMap.get(a.patientId) || { name: 'Unknown', phone: '', category: 'Umum', diagnosis: '-' };

                    // Sanitize Phone for WA
                    let phone = (p.phone || "").toString().replace(/[^0-9]/g, '');
                    if (phone.startsWith('0')) phone = '62' + phone.substring(1);
                    if (phone.startsWith('8')) phone = '62' + phone;

                    // Generate WA Link
                    let waLink = "";
                    if (phone) {
                        const waText = `Assalamualaikum 👋\n\nMengingatkan kembali untuk jadwal Fisioterapi besok ya: 👇\n\n📅 Tanggal: ${dateIndo}\n⏰ Jam: ${a.time} WIB\n📍 Lokasi: ${p.category || 'Klinik'}\n📝 Catatan: ${a.notes || '-'}\n\nMohon konfirmasinya. Terima kasih! 🙏\n~ Admin FISIOTA`;
                        waLink = `[Chat WA](https://wa.me/${phone}?text=${encodeURIComponent(waText)})`;
                    } else {
                        waLink = ``;
                    }

                    // Emoji Logic based on Category/Location (Simple heuristic)
                    const locEmoji = (p.category && p.category.toLowerCase().includes('home')) ? '🏠' : '🏥';

                    msg += `${index + 1}. ${locEmoji} (${p.category || 'Umum'}) *${p.name}*  ${waLink}\n`;
                    msg += `    ⏰ ${a.time} WIB | 🩺 ${p.diagnosis || '-'}\n`;
                    msg += `    📝 ${a.notes || '-'}\n\n`;
                });

                msg += `━━━━━━━━━━━━━━━━━━\n✨ Semangat melayani`;

                // --- BUILD EMAIL MESSAGE (HTML) ---
                let htmlRows = '';
                tomorrowAppts.forEach(a => {
                    const p = patientMap.get(a.patientId) || { name: 'Unknown', category: '-', diagnosis: '-' };
                    htmlRows += `
                        <tr style="border-bottom: 1px solid #e2e8f0;">
                            <td style="padding: 12px; font-weight: bold; color: #1e293b; width: 80px;">${a.time}</td>
                            <td style="padding: 12px;">
                                <div style="font-weight: bold; color: #0f172a;">${p.name}</div>
                                <div style="font-size: 12px; color: #64748b;">${p.category} | ${p.diagnosis}</div>
                            </td>
                            <td style="padding: 12px; color: #475569; font-style: italic;">${a.notes || '-'}</td>
                        </tr>
                    `;
                });

                let htmlBody = `
                    <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; background: #ffffff;">
                        <div style="background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%); padding: 25px; text-align: center;">
                            <h2 style="color: white; margin: 0; font-size: 20px;">☀️ JADWAL TERAPI BESOK</h2>
                            <p style="color: #dbeafe; margin: 5px 0 0; font-weight: 500;">${dateIndo}</p>
                        </div>
                        <div style="padding: 20px;">
                            <table style="width: 100%; border-collapse: collapse;">
                                <thead>
                                    <tr>
                                        <th style="text-align: left; padding: 10px; color: #64748b; font-size: 12px; text-transform: uppercase;">Waktu</th>
                                        <th style="text-align: left; padding: 10px; color: #64748b; font-size: 12px; text-transform: uppercase;">Pasien</th>
                                        <th style="text-align: left; padding: 10px; color: #64748b; font-size: 12px; text-transform: uppercase;">Catatan</th>
                                    </tr>
                                </thead>
                                <tbody>${htmlRows}</tbody>
                            </table>
                            <div style="margin-top: 25px; text-align: center;">
                                <span style="background: #f1f5f9; padding: 6px 12px; border-radius: 20px; color: #475569; font-size: 12px; font-weight: 600;">👥 Total: ${tomorrowAppts.length} Pasien</span>
                            </div>
                        </div>
                        <div style="background: #f8fafc; padding: 15px; text-align: center; border-top: 1px solid #e2e8f0;">
                            <p style="margin: 0; color: #94a3b8; font-size: 11px;">✨ Semangat melayani • FISIOTA ERM System</p>
                        </div>
                    </div>
                `;

                // 1. Send Telegram
                if (tgChatId) {
                    const res = sendTelegram(tgToken, tgChatId, msg);
                    Logger.log(`   -> Telegram Sent? ${res}`);
                } else {
                    Logger.log("   -> Skipped Telegram: No Chat ID");
                }

                // 2. Send Email
                const emailReceiver = clientConfig.get('EMAIL_RECEIVER');
                const emailSender = clientConfig.get('EMAIL_SENDER');

                if (emailReceiver) {
                    const resEmail = sendEmail(emailReceiver, `☀️ Jadwal Terapi - ${dateIndo}`, htmlBody, emailSender);
                    Logger.log(`   -> Email Sent to ${emailReceiver}? ${resEmail}`);
                } else {
                    Logger.log("   -> Skipped Email: No Receiver Address");
                }
            }
        } catch (e) {
            Logger.log(`❌ Failed for Client ${key}: ${e.toString()}`);
        }
    });
    Logger.log("✅ FINISHED.");
}

// ⚠️ JALANKAN INI SEKALI UNTUK MUNCULKAN POPUP IZIN
function forceAuth() {
    UrlFetchApp.fetch("https://www.google.com");
    MailApp.getRemainingDailyQuota();
    Logger.log("Izin Berhasil Diberikan!");
}
