
const settings = {
  // WhatsApp Bot Settings
  packname: 'ALASTOR-XMD',
  author: 'CODEBREAKER',
  botName: "ALASTOR-XMD",
  botOwner: 'CODEBREAKER',
  ownerNumber: '2347030626048',
  giphyApiKey: 'NrSjG6var2uiuSYDm0xTqCX0xcFgGj4s',
  commandMode: "public",
  maxStoreMessages: 20,
  storeWriteInterval: 10000,
  description: "This is a bot for managing group commands and automating tasks.",
  version: "2.0.0",
  updateZipUrl: "https://github.com/RedzAdmin/ALASTOR-XMD2/archive/refs/heads/main.zip",
  
  // Telegram Bot Settings
  telegram: {
    token: process.env.TELEGRAM_TOKEN || '8110692904:AAFHnlFdOdEfC9h_KQMFpolLP5Zebw-A-cQ',
    adminIds: [
      '7711882574' // Replace with your Telegram ID
      // Add more admin IDs like: '123456789', '987654321'
    ],
    botUsername: 'darkempiretechbot'
  }
};

module.exports = settings;