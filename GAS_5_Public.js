/**
 * ERM FISIOTA BACKEND - V5.0 (MODULAR)
 * FILE: 5_Public.gs
 * Deskripsi: Endpoint khusus untuk Public Booking (Pasien).
 */

function handlePublicBooking(e, data) {
    const ss = getSpreadsheet(); // Uses TARGET_SHEET_ID from Main.gs (set via sheet_id param)

    // 1. Validation
    if (!data.date || !data.time || !data.name || !data.contact) {
        return createJSONOutput({ status: "error", message: "Data tidak lengkap (Tanggal, Jam, Nama, Kontak wajib diisi)." });
    }

    // 2. Check Availability (Prevent Double Booking)
    const apptSheet = ss.getSheetByName(SHEET_NAMES.APPOINTMENTS);
    if (apptSheet && apptSheet.getLastRow() > 1) {
        const rows = apptSheet.getDataRange().getValues();
        // Skip header
        for (let i = 1; i < rows.length; i++) {
            const row = rows[i];
            // Format existing date to YYYY-MM-DD
            let rDate = row[2];
            if (rDate instanceof Date) rDate = Utilities.formatDate(rDate, TIMEZONE, "yyyy-MM-dd");

            const rTime = row[3];
            const rStatus = row[8]; // Index 8 is 'status' (based on new headers)

            // If same date, same time, and NOT rejected/cancelled
            if (rDate === data.date && rTime === data.time && rStatus !== 'REJECTED' && rStatus !== 'CANCELLED') {
                return createJSONOutput({ status: "error", message: "Maaf, slot waktu ini sudah terisi." });
            }
        }
    }

    // 3. Create Booking Record
    const newId = "APT-" + Date.now(); // Simple ID generation

    const newAppointment = {
        id: newId,
        patientId: 'GUEST', // Special marker for non-registered
        date: data.date,
        time: data.time,
        therapistId: '-',
        notes: data.complaint || '-',
        groupId: '-',
        fee: 0,
        status: 'PENDING',
        visitor_name: data.name,
        visitor_contact: data.contact
    };

    // 4. Save to Sheet
    // We reuse the existing logic or just append
    const sheet = getOrInsertSheet(ss, SHEET_NAMES.APPOINTMENTS, HEADERS.APPOINTMENTS);

    const rowData = HEADERS.APPOINTMENTS.map(k => {
        return newAppointment[k] || "";
    });

    sheet.appendRow(rowData);

    // 5. Optional: Send Notification to Admin (Telegram) if Configured
    try {
        const config = getConfigMap(ss);
        if (config.get('TG_BOT_TOKEN') && config.get('TG_CHAT_ID')) {
            const msg = `🔔 *BOOKING BARU PENDING*\n\n` +
                `👤: ${data.name}\n` +
                `📅: ${data.date} | ⏰ ${data.time}\n` +
                `📞: ${data.contact}\n` +
                `📝: ${data.complaint || '-'}\n\n` +
                `Mohon cek aplikasi dan Konfirmasi/Tolak.`;
            sendTelegram(config.get('TG_BOT_TOKEN'), config.get('TG_CHAT_ID'), msg);
        }
    } catch (e) {
        console.warn("Failed to send notif: " + e);
    }

    return createJSONOutput({
        status: "success",
        message: "Permintaan Booking berhasil dikirim! Mohon tunggu konfirmasi admin via WhatsApp.",
        booking_id: newId
    });
}
