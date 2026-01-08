[file name]: telegram-bot.js
[file content begin]
const TelegramBot = require('node-telegram-bot-api');
const fs = require('fs');
const path = require('path');
const settings = require('./settings');

class TelegramAdminBot {
    constructor() {
        // Get config from settings.js
        this.telegramConfig = settings.telegram;
        this.token = this.telegramConfig.token;
        this.adminIds = this.telegramConfig.adminIds || [];
        
        if (!this.token || this.token === 'YOUR_TELEGRAM_BOT_TOKEN') {
            console.log('╭━━━━━━━━━━━━━━━━━━┈⊷');
            console.log('┃✮│➣ ERROR: TELEGRAM TOKEN NOT SET');
            console.log('╰━━━━━━━━━━━━━━━━━━┈⊷');
            console.log('Please set TELEGRAM_TOKEN in .env file or update settings.js');
            console.log('Get token from @BotFather on Telegram');
            return;
        }
        
        this.bot = new TelegramBot(this.token, { polling: true });
        
        this.usersFile = './data/telegram-users.json';
        this.sessionsFile = './data/sessions.json';
        this.bannedFile = './data/banned-users.json';
        
        this.loadData();
        this.setupCommands();
        
        console.log('╭━━━━━━━━━━━━━━━━━━┈⊷');
        console.log(`┃✮│➣ TELEGRAM BOT STARTED`);
        console.log(`┃✮│➣ Bot: ${this.telegramConfig.botUsername}`);
        console.log(`┃✮│➣ Admins: ${this.adminIds.length}`);
        console.log('╰━━━━━━━━━━━━━━━━━━┈⊷');
    }
    
    loadData() {
        // Create data directory if doesn't exist
        if (!fs.existsSync('./data')) {
            fs.mkdirSync('./data', { recursive: true });
        }
        
        // Load users data
        if (!fs.existsSync(this.usersFile)) {
            fs.writeFileSync(this.usersFile, JSON.stringify({ users: [] }, null, 2));
        }
        if (!fs.existsSync(this.sessionsFile)) {
            fs.writeFileSync(this.sessionsFile, JSON.stringify({ sessions: {} }, null, 2));
        }
        if (!fs.existsSync(this.bannedFile)) {
            fs.writeFileSync(this.bannedFile, JSON.stringify({ banned: [] }, null, 2));
        }
    }
    
    isAdmin(userId) {
        return this.adminIds.includes(userId.toString());
    }
    
    formatMessage(text, title = 'ALASTOR-XD') {
        return `╭––『 ${title} 』
┆❏ ${text}
╰–––––––––––––––༓
╭━━━━━━━━━━━━━━━━━━┈⊷
┃✮│➣ *SYSTEM MESSAGE*
╰━━━━━━━━━━━━━━━━━━┈⊷`;
    }
    
    setupCommands() {
        // ==================== /pair command ====================
        this.bot.onText(/\/pair(?:\s+(\d+))?/, async (msg, match) => {
            const chatId = msg.chat.id;
            const userId = msg.from.id;
            const phoneNumber = match[1];
            
            if (!phoneNumber) {
                const helpText = this.formatMessage(
                    '*Usage:* /pair [phone-number]\n\n' +
                    '*Example:* /pair 2347030626048\n\n' +
                    'Enter WhatsApp number without + symbol\n' +
                    'CountryCode + Number only',
                    'Pair Command'
                );
                return this.bot.sendMessage(chatId, helpText, { 
                    parse_mode: 'Markdown' 
                });
            }
            
            // Validate phone number
            if (!/^\d{10,15}$/.test(phoneNumber)) {
                const errorText = this.formatMessage(
                    `*Invalid Number:* ${phoneNumber}\n\n` +
                    '*Valid Format:* 10-15 digits\n' +
                    'No spaces or symbols\n\n' +
                    '*Examples:*\n' +
                    '• Nigeria: 2347030626048\n' +
                    '• India: 919876543210\n' +
                    '• US: 15551234567',
                    'Invalid Number'
                );
                return this.bot.sendMessage(chatId, errorText, { 
                    parse_mode: 'Markdown' 
                });
            }
            
            // Check if already paired
            const sessionData = JSON.parse(fs.readFileSync(this.sessionsFile));
            if (sessionData.sessions[phoneNumber]) {
                const existingText = this.formatMessage(
                    `*Number Already Paired*\n\n` +
                    `*Phone:* ${phoneNumber}\n` +
                    `*Paired:* ${sessionData.sessions[phoneNumber].generated}\n\n` +
                    'Use /delpair to remove existing session first.',
                    'Already Paired'
                );
                return this.bot.sendMessage(chatId, existingText, { 
                    parse_mode: 'Markdown' 
                });
            }
            
            // Generate pairing code (6 digits)
            const pairingCode = Math.floor(100000 + Math.random() * 900000);
            const formattedCode = pairingCode.toString().match(/.{1,3}/g)?.join('-') || pairingCode;
            
            // Save session
            sessionData.sessions[phoneNumber] = {
                code: pairingCode.toString(),
                formattedCode: formattedCode,
                generated: new Date().toISOString(),
                telegramUser: userId,
                username: msg.from.username || 'Unknown',
                expires: Date.now() + 5 * 60 * 1000 // 5 minutes
            };
            fs.writeFileSync(this.sessionsFile, JSON.stringify(sessionData, null, 2));
            
            // Add user to users list
            const usersData = JSON.parse(fs.readFileSync(this.usersFile));
            if (!usersData.users.some(u => u.id === userId)) {
                usersData.users.push({
                    id: userId,
                    username: msg.from.username || 'Unknown',
                    first_name: msg.from.first_name || '',
                    last_name: msg.from.last_name || '',
                    phone: phoneNumber,
                    joined: new Date().toISOString()
                });
                fs.writeFileSync(this.usersFile, JSON.stringify(usersData, null, 2));
            }
            
            const successText = this.formatMessage(
                `*Pairing Code Generated*\n\n` +
                `*Phone Number:* ${phoneNumber}\n` +
                `*Pairing Code:* ${formattedCode}\n\n` +
                `*Instructions:*\n` +
                `1. Open WhatsApp\n` +
                `2. Go to Settings > Linked Devices\n` +
                `3. Tap "Link a Device"\n` +
                `4. Enter code: ${formattedCode}\n\n` +
                `*Note:* Code expires in 5 minutes`,
                'Pairing Successful'
            );
            
            await this.bot.sendMessage(chatId, successText, { 
                parse_mode: 'Markdown' 
            });
        });
        
        // ==================== /delpair command ====================
        this.bot.onText(/\/delpair(?:\s+(\d+))?/, async (msg, match) => {
            const chatId = msg.chat.id;
            const phoneNumber = match[1];
            
            if (!phoneNumber) {
                const helpText = this.formatMessage(
                    '*Usage:* /delpair [phone-number]\n\n' +
                    '*Example:* /delpair 2347030626048\n\n' +
                    'Deletes session for specified number',
                    'Delete Pair'
                );
                return this.bot.sendMessage(chatId, helpText, { 
                    parse_mode: 'Markdown' 
                });
            }
            
            const sessionData = JSON.parse(fs.readFileSync(this.sessionsFile));
            
            if (sessionData.sessions[phoneNumber]) {
                delete sessionData.sessions[phoneNumber];
                fs.writeFileSync(this.sessionsFile, JSON.stringify(sessionData, null, 2));
                
                const successText = this.formatMessage(
                    `*Session Deleted*\n\n` +
                    `*Phone Number:* ${phoneNumber}\n\n` +
                    `All pairing data removed from system.`,
                    'Session Deleted'
                );
                return this.bot.sendMessage(chatId, successText, { 
                    parse_mode: 'Markdown' 
                });
            } else {
                const errorText = this.formatMessage(
                    `*No Session Found*\n\n` +
                    `*Phone Number:* ${phoneNumber}\n\n` +
                    `This number is not paired or already deleted.`,
                    'No Session Found'
                );
                return this.bot.sendMessage(chatId, errorText, { 
                    parse_mode: 'Markdown' 
                });
            }
        });
        
        // ==================== /ban command (ADMIN ONLY) ====================
        this.bot.onText(/\/ban(?:\s+(\d+))?/, async (msg, match) => {
            const chatId = msg.chat.id;
            const userId = msg.from.id;
            const targetUserId = match[1];
            
            // Check if user is admin
            if (!this.isAdmin(userId)) {
                const errorText = this.formatMessage(
                    '*Access Denied*\n\n' +
                    'This command is for administrators only.',
                    'Admin Command'
                );
                return this.bot.sendMessage(chatId, errorText, { 
                    parse_mode: 'Markdown' 
                });
            }
            
            if (!targetUserId) {
                const helpText = this.formatMessage(
                    '*Admin Command:* /ban [user-id]\n\n' +
                    '*Example:* /ban 123456789\n\n' +
                    'Bans a user from using the bot',
                    'Ban Command'
                );
                return this.bot.sendMessage(chatId, helpText, { 
                    parse_mode: 'Markdown' 
                });
            }
            
            const bannedData = JSON.parse(fs.readFileSync(this.bannedFile));
            
            if (!bannedData.banned.includes(targetUserId)) {
                bannedData.banned.push(targetUserId);
                fs.writeFileSync(this.bannedFile, JSON.stringify(bannedData, null, 2));
                
                const successText = this.formatMessage(
                    `*User Banned Successfully*\n\n` +
                    `*User ID:* ${targetUserId}\n` +
                    `*Banned by:* ${userId}\n` +
                    `*Time:* ${new Date().toLocaleString()}`,
                    'User Banned'
                );
                return this.bot.sendMessage(chatId, successText, { 
                    parse_mode: 'Markdown' 
                });
            } else {
                const errorText = this.formatMessage(
                    `*User Already Banned*\n\n` +
                    `*User ID:* ${targetUserId}\n` +
                    `*Status:* Already in banned list`,
                    'Already Banned'
                );
                return this.bot.sendMessage(chatId, errorText, { 
                    parse_mode: 'Markdown' 
                });
            }
        });
        
        // ==================== /checkusersc command (ADMIN ONLY) ====================
        this.bot.onText(/\/checkusersc/, async (msg) => {
            const chatId = msg.chat.id;
            const userId = msg.from.id;
            
            // Check if user is admin
            if (!this.isAdmin(userId)) {
                const errorText = this.formatMessage(
                    '*Access Denied*\n\n' +
                    'This command is for administrators only.',
                    'Admin Command'
                );
                return this.bot.sendMessage(chatId, errorText, { 
                    parse_mode: 'Markdown' 
                });
            }
            
            const usersData = JSON.parse(fs.readFileSync(this.usersFile));
            const sessionsData = JSON.parse(fs.readFileSync(this.sessionsFile));
            const bannedData = JSON.parse(fs.readFileSync(this.bannedFile));
            
            const totalUsers = usersData.users.length;
            const activeSessions = Object.keys(sessionsData.sessions).length;
            const bannedUsers = bannedData.banned.length;
            
            const statsText = this.formatMessage(
                `*Bot Statistics*\n\n` +
                `*Total Users:* ${totalUsers}\n` +
                `*Active Sessions:* ${activeSessions}\n` +
                `*Banned Users:* ${bannedUsers}\n\n` +
                `*Recent Users (Last 5):*\n` +
                `${usersData.users.slice(-5).map((u, i) => 
                    `${i+1}. ${u.username} (${u.phone})`
                ).join('\n')}`,
                'User Statistics'
            );
            
            await this.bot.sendMessage(chatId, statsText, { 
                parse_mode: 'Markdown' 
            });
        });
        
        // ==================== /broadcast command (ADMIN ONLY) ====================
        this.bot.onText(/\/broadcast(.+)?/, async (msg, match) => {
            const chatId = msg.chat.id;
            const userId = msg.from.id;
            const message = match[1] ? match[1].trim() : '';
            
            // Check if user is admin
            if (!this.isAdmin(userId)) {
                const errorText = this.formatMessage(
                    '*Access Denied*\n\n' +
                    'This command is for administrators only.',
                    'Admin Command'
                );
                return this.bot.sendMessage(chatId, errorText, { 
                    parse_mode: 'Markdown' 
                });
            }
            
            if (!message) {
                const helpText = this.formatMessage(
                    '*Admin Command:* /broadcast [message]\n\n' +
                    '*Example:* /broadcast Bot update coming soon\n\n' +
                    'Sends message to all registered users',
                    'Broadcast Command'
                );
                return this.bot.sendMessage(chatId, helpText, { 
                    parse_mode: 'Markdown' 
                });
            }
            
            const usersData = JSON.parse(fs.readFileSync(this.usersFile));
            const broadcastText = this.formatMessage(
                `*BROADCAST MESSAGE*\n\n` +
                `${message}\n\n` +
                `*From:* Admin\n` +
                `*Time:* ${new Date().toLocaleString()}`,
                'Announcement'
            );
            
            let sent = 0;
            let failed = 0;
            
            // Send to all users
            for (const user of usersData.users) {
                try {
                    await this.bot.sendMessage(user.id, broadcastText, { 
                        parse_mode: 'Markdown' 
                    });
                    sent++;
                    await new Promise(resolve => setTimeout(resolve, 50)); // Delay to avoid rate limit
                } catch (error) {
                    failed++;
                }
            }
            
            const resultText = this.formatMessage(
                `*Broadcast Completed*\n\n` +
                `*Message:* ${message.substring(0, 50)}${message.length > 50 ? '...' : ''}\n` +
                `*Sent to:* ${sent} users\n` +
                `*Failed:* ${failed} users\n` +
                `*Total Users:* ${usersData.users.length}`,
                'Broadcast Report'
            );
            
            await this.bot.sendMessage(chatId, resultText, { 
                parse_mode: 'Markdown' 
            });
        });
        
        // ==================== /start command ====================
        this.bot.onText(/\/start/, (msg) => {
            const chatId = msg.chat.id;
            const userId = msg.from.id;
            const isAdmin = this.isAdmin(userId);
            
            let helpText = this.formatMessage(
                `*Welcome to ALASTOR-XD Pairing Bot*\n\n` +
                `*Available Commands:*\n` +
                `/pair [number] - Generate WhatsApp pairing code\n` +
                `/delpair [number] - Delete session for number\n\n` +
                `${isAdmin ? '*Admin Commands:*\n' +
                `/ban [user-id] - Ban a user\n` +
                `/checkusersc - Check user statistics\n` +
                `/broadcast [msg] - Broadcast to all users\n\n` : ''}` +
                `*Format:*\n` +
                `• Number: 2347030626048 (without +)\n` +
                `• Country code + phone number`,
                'Help Menu'
            );
            
            this.bot.sendMessage(chatId, helpText, { 
                parse_mode: 'Markdown' 
            });
        });
        
        // ==================== /help command ====================
        this.bot.onText(/\/help/, (msg) => {
            const chatId = msg.chat.id;
            const userId = msg.from.id;
            const isAdmin = this.isAdmin(userId);
            
            let helpText = this.formatMessage(
                `*Available Commands:*\n\n` +
                `*/pair [number]*\n` +
                `Generate WhatsApp pairing code\n\n` +
                `*/delpair [number]*\n` +
                `Delete session for number\n\n` +
                `${isAdmin ? `*/ban [user-id]*\n` +
                `Ban a user (Admin only)\n\n` +
                `*/checkusersc*\n` +
                `Check user statistics (Admin only)\n\n` +
                `*/broadcast [msg]*\n` +
                `Broadcast to all users (Admin only)\n\n` : ''}` +
                `*Example:*\n` +
                `/pair 2347030626048`,
                'Command List'
            );
            
            this.bot.sendMessage(chatId, helpText, { 
                parse_mode: 'Markdown' 
            });
        });
        
        // Error handling
        this.bot.on('polling_error', (error) => {
            console.log('╭━━━━━━━━━━━━━━━━━━┈⊷');
            console.log('┃✮│➣ TELEGRAM POLLING ERROR');
            console.log(`┃✮│➣ ${error.message}`);
            console.log('╰━━━━━━━━━━━━━━━━━━┈⊷');
        });
    }
}

module.exports = TelegramAdminBot;
[file content end]