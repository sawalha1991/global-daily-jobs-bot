// SECURE CLOUD BOT - No hardcoded tokens
const axios = require('axios');
const fs = require('fs').promises;

// ===== CONFIGURATION =====
const BOT_TOKEN = process.env.BOT_TOKEN;
const ADMIN_ID = process.env.ADMIN_ID;
const DATA_FILE = process.env.DATA_FILE || 'subscribers.json';

// Validate required environment variables
if (!BOT_TOKEN) {
    console.error('❌ ERROR: BOT_TOKEN environment variable is required');
    console.error('Set it in Oracle Cloud: BOT_TOKEN=your_new_token_here');
    process.exit(1);
}

if (!ADMIN_ID) {
    console.error('❌ ERROR: ADMIN_ID environment variable is required');
    console.error('Set it in Oracle Cloud: ADMIN_ID=your_telegram_id');
    process.exit(1);
}

console.log('🤖 SECURE CLOUD BOT STARTING...');
console.log(`Admin ID: ${ADMIN_ID}`);
console.log('✅ No hardcoded tokens - using environment variables');
console.log('Press Ctrl+C to stop\n');

// ===== WELCOME MESSAGES (same as before) =====
const WELCOME_MESSAGES = {
    EN: `👋 Welcome to Global Daily Jobs!

Fresh job opportunities delivered straight to your Telegram 🚀

Our Plans:
📌 Free — Monthly digest
 Join: t.me/globaldailyjobs

⚡ Basic — Weekly personalized digest
 $5/month

🚀 Pro — Daily personalized digest
 $10/month

To subscribe to Basic or Pro:
1️⃣ Open Binance app
2️⃣ Tap Pay → Send to Binance User
3️⃣ Search Binance ID: 76826904
4️⃣ Send $5 (Basic) or $10 (Pro) in USDT
5️⃣ Send payment screenshot here (in this chat)
6️⃣ Fill preferences form: https://docs.google.com/forms/d/e/1FAIpQLSfo4001h0mEVGpJZ2q3BIe76uQGkxjCOi9JpJD_kFbze_xetw/viewform?usp=publish-editor

We activate within 24 hours ✅`,

    AR: `👋 أهلاً بك في وظائف يومية عالمية!

أفضل الفرص الوظيفية تُوصَل مباشرة إلى تليجرامك 🚀

خططنا:
📌 مجاني — نشرة شهرية
 انضم: t.me/wazaif_yawmiya

⚡ أساسي — نشرة أسبوعية مخصصة
 5$ شهرياً

🚀 محترف — نشرة يومية مخصصة
 10$ شهرياً

للاشتراك في الأساسي أو المحترف:
1️⃣ افتح تطبيق Binance
2️⃣ اضغط Pay → أرسل إلى مستخدم Binance
3️⃣ ابحث عن معرف Binance: 76826904
4️⃣ أرسل 5$ (أساسي) أو 10$ (محترف) بعملة USDT
5️⃣ أرسل صورة إيصال الدفع هنا (في هذه المحادثة)
6️⃣ املأ استمارة التفضيلات: https://docs.google.com/forms/d/e/1FAIpQLSfo4001h0mEVGpJZ2q3BIe76uQGkxjCOi9JpJD_kFbze_xetw/viewform?usp=publish-editor

نقوم بالتفعيل خلال 24 ساعة ✅`
};

// ===== PAYMENT RESPONSES =====
const PAYMENT_RESPONSES = {
    EN: `✅ Payment screenshot received! Thank you! We'll activate within 24 hours.`,
    AR: `✅ تم استلام صورة إيصال الدفع! شكراً! سنقوم بالتفعيل خلال 24 ساعة.`
};

// ===== SIMPLE STORAGE =====
async function logUser(userId, username, action) {
    const log = `${new Date().toISOString()} | User: ${userId} (@${username}) | Action: ${action}\n`;
    await fs.appendFile('bot_log.txt', log);
    console.log(`📝 ${log.trim()}`);
}

// ===== TELEGRAM HELPERS =====
async function sendMessage(chatId, text, options = {}) {
    try {
        await axios.post(
            `https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`,
            {
                chat_id: chatId,
                text: text,
                parse_mode: 'HTML',
                ...options
            }
        );
        return true;
    } catch (error) {
        console.error(`Send error:`, error.message);
        return false;
    }
}

async function forwardToAdmin(fromChatId, messageId) {
    try {
        await axios.post(
            `https://api.telegram.org/bot${BOT_TOKEN}/forwardMessage`,
            {
                chat_id: ADMIN_ID,
                from_chat_id: fromChatId,
                message_id: messageId
            }
        );
        return true;
    } catch (error) {
        console.error('Forward error:', error.message);
        return false;
    }
}

// ===== MAIN BOT =====
async function startBot() {
    let offset = 0;
    
    while (true) {
        try {
            const response = await axios.get(
                `https://api.telegram.org/bot${BOT_TOKEN}/getUpdates`,
                { params: { offset: offset, timeout: 30 } }
            );
            
            if (response.data.ok && response.data.result.length > 0) {
                for (const update of response.data.result) {
                    offset = update.update_id + 1;
                    
                    // /start command
                    if (update.message && update.message.text === '/start') {
                        const user = update.message.from;
                        await logUser(user.id, user.username, 'started');
                        
                        await sendMessage(update.message.chat.id, 
                            `👋 Hello ${user.first_name || 'there'}!\n\nPlease choose your language:`, {
                            reply_markup: {
                                inline_keyboard: [
                                    [
                                        { text: "🇺🇸 English", callback_data: "lang_EN" },
                                        { text: "🇸🇦 العربية", callback_data: "lang_AR" }
                                    ]
                                ]
                            }
                        });
                    }
                    
                    // Language selection
                    if (update.callback_query) {
                        const cb = update.callback_query;
                        const chatId = cb.message.chat.id;
                        const userId = cb.from.id;
                        
                        if (cb.data.startsWith('lang_')) {
                            const lang = cb.data.split('_')[1];
                            await logUser(userId, cb.from.username, `selected ${lang}`);
                            
                            await sendMessage(chatId, WELCOME_MESSAGES[lang]);
                            
                            // Answer callback
                            await axios.post(
                                `https://api.telegram.org/bot${BOT_TOKEN}/answerCallbackQuery`,
                                { callback_query_id: cb.id }
                            );
                        }
                    }
                    
                    // Payment screenshots
                    if (update.message && (update.message.photo || update.message.document)) {
                        const chatId = update.message.chat.id;
                        const userId = update.message.from.id;
                        
                        await logUser(userId, update.message.from.username, 'sent payment screenshot');
                        
                        // Forward to admin
                        await forwardToAdmin(chatId, update.message.message_id);
                        
                        // Send response
                        await sendMessage(chatId, PAYMENT_RESPONSES.EN); // Default English
                    }
                }
            }
            
        } catch (error) {
            console.error('Polling error:', error.message);
            await new Promise(resolve => setTimeout(resolve, 5000));
        }
    }
}

// Start
startBot().catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
});