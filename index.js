const express = require('express');
const { Client, GatewayIntentBits } = require('discord.js');

const app = express();
app.use(express.json());

app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, x-api-secret');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

const BOT_TOKEN = process.env.BOT_TOKEN;
const API_SECRET = process.env.API_SECRET;
const USER_ID = process.env.DISCORD_USER_ID;

client.once('ready', () => {
  console.log(`Bot logged in as ${client.user.tag}`);
});

client.on('error', (err) => {
  console.error('Discord client error:', err);
});

app.get('/', (req, res) => {
  res.send('UpAlert bot backend running. Bot status: ' + (client.isReady() ? 'online' : 'connecting'));
});

app.post('/notify', async (req, res) => {
  const auth = req.headers['x-api-secret'];
  if (auth !== API_SECRET) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const { job, score, matchedKeywords } = req.body;
  if (!job) return res.status(400).json({ error: 'Missing job data' });

  try {
    const user = await client.users.fetch(USER_ID);

    const embed = {
      title: job.title || 'Untitled Job',
      url: job.url || '',
      color: score >= 70 ? 0x1d9e75 : 0xba7517,
      fields: [
        { name: 'Match score', value: `${score}%`, inline: true },
        { name: 'Posted', value: job.postedTime || 'Unknown', inline: true },
        { name: 'Budget', value: job.budget || 'Not stated', inline: true },
        { name: 'Connects', value: `${job.connectCost ?? '?'}`, inline: true },
        { name: 'Client spend', value: job.clientSpend || 'Unknown', inline: true },
        { name: 'Rating', value: `${job.clientStars ?? '?'} (${job.clientReviewCount ?? 0} reviews)`, inline: true },
        { name: 'Hire rate', value: job.clientHireRate || 'N/A', inline: true },
        { name: 'Job success', value: job.clientJobSuccess || 'N/A', inline: true },
        { name: 'Country', value: job.clientCountry || 'Unknown', inline: true },
        { name: 'Matched keywords', value: (matchedKeywords || []).join(', ') || '—', inline: false },
        { name: 'Description', value: (job.description || '').slice(0, 300) + '...', inline: false },
      ],
      footer: { text: 'UpAlert' },
      timestamp: new Date().toISOString(),
    };

    await user.send({ embeds: [embed] });
    res.json({ success: true });
  } catch (err) {
    console.error('DM send failed:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

client.login(BOT_TOKEN);

app.listen(process.env.PORT || 3000, () => {
  console.log('Server started on port', process.env.PORT || 3000);
});
