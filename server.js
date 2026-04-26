const TelegramBot = require('node-telegram-bot-api');
const fs = require('fs');

const token = process.env.BOT_TOKEN;
const ADMIN_ID = Number(process.env.ADMIN_ID);

const bot = new TelegramBot(token, { polling: true });

const DB_FILE = './db.json';

function readDB() {
  return JSON.parse(fs.readFileSync(DB_FILE));
}

function writeDB(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

// START
bot.onText(/\/start/, (msg) => {
  const chatId = msg.chat.id;
  const db = readDB();

  const keyboard = db.players.map((p, i) => ({
    text: p.name,
    callback_data: 'player_' + i
  }));

  bot.sendMessage(chatId, "PUBG o'yinchilar:", {
    reply_markup: {
      inline_keyboard: chunkArray(keyboard, 2) // 2 ta yonma-yon
    }
  });
});

// PLAYER BOSILGANDA
bot.on('callback_query', (query) => {
  const data = query.data;
  const msg = query.message;
  const chatId = msg.chat.id;

  if (data.startsWith('player_')) {
    const index = data.split('_')[1];
    const db = readDB();
    const player = db.players[index];

    bot.sendPhoto(chatId, player.photo, {
      caption: `👤 ${player.name}\n\n${player.info}`
    });
  }

  // ADMIN ADD
  if (data === 'admin_add') {
    bot.sendMessage(chatId, "Ism yubor:");
    bot.once('message', (m1) => {
      const name = m1.text;

      bot.sendMessage(chatId, "Rasm yubor:");
      bot.once('photo', (m2) => {
        const photo = m2.photo.pop().file_id;

        bot.sendMessage(chatId, "Info yoz:");
        bot.once('message', (m3) => {
          const info = m3.text;

          const db = readDB();
          db.players.push({ name, photo, info });
          writeDB(db);

          bot.sendMessage(chatId, "✅ Qo'shildi!");
        });
      });
    });
  }
});

// ADMIN PANEL
bot.onText(/\/admin/, (msg) => {
  if (msg.from.id !== ADMIN_ID) return;

  bot.sendMessage(msg.chat.id, "Admin panel", {
    reply_markup: {
      inline_keyboard: [
        [{ text: "➕ Qo‘shish", callback_data: "admin_add" }]
      ]
    }
  });
});

// helper
function chunkArray(arr, size) {
  let res = [];
  for (let i = 0; i < arr.length; i += size) {
    res.push(arr.slice(i, i + size));
  }
  return res;
}