import twilio from 'twilio';

const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const fromNumber = process.env.TWILIO_WHATSAPP_NUMBER;

const client = (accountSid && authToken) ? twilio(accountSid, authToken) : null;

/**
 * Sends a WhatsApp message via Twilio
 * @param to The recipient's phone number (with country code, e.g., +1234567890)
 * @param body The message content
 */
export const sendWhatsApp = async (to: string, body: string) => {
    if (!client || !fromNumber) {
        console.error('[WhatsApp] Configuration Missing:');
        console.error(' - TWILIO_ACCOUNT_SID:', accountSid ? 'EXISTS' : 'MISSING');
        console.error(' - TWILIO_AUTH_TOKEN:', authToken ? 'EXISTS' : 'MISSING');
        console.error(' - TWILIO_WHATSAPP_NUMBER:', fromNumber ? 'EXISTS' : 'MISSING');
        return { success: false, error: 'Twilio not configured' };
    }

    try {
        // Ensure fromNumber and to are clean of prefixes then re-prefixed
        const cleanFrom = fromNumber.trim().startsWith('whatsapp:') ? fromNumber.split(':')[1].trim() : fromNumber.trim();
        const cleanTo = to.trim().startsWith('whatsapp:') ? to.split(':')[1].trim() : to.trim();

        const message = await client.messages.create({
            body,
            from: `whatsapp:${cleanFrom}`,
            to: `whatsapp:${cleanTo}`
        });

        console.log(`[WhatsApp] Dispatch Success. To: ${cleanTo}, SID: ${message.sid}`);
        return { success: true, sid: message.sid };
    } catch (error: any) {
        console.error('[WhatsApp] Critical Send Error:');
        console.error(' - Body:', body);
        console.error(' - To:', to);
        console.error(' - Error:', error.message);
        if (error.code) console.error(' - Twilio Code:', error.code);
        return { success: false, error: error.message };
    }
};
