const express = require('express');
const { Client, GatewayIntentBits, EmbedBuilder } = require('discord.js');

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

client.once('ready', () => {
  console.log(`Bot logged in as ${client.user.tag}`);
});

client.login(process.env.BOT_TOKEN);

const app = express();
app.use(express.json());

function valueOr(value, fallback = 'N/A') {
  if (value === undefined || value === null || value === '') return fallback;
  return String(value);
}

function buildStars(rating, reviewCount) {
  const numeric = Number(rating);
  if (!Number.isFinite(numeric)) return 'N/A';
  const rounded = Math.round(numeric);
  const filled = Math.max(0, Math.min(5, rounded));
  const stars = '★'.repeat(filled) + '☆'.repeat(5 - filled);
  const count = reviewCount === undefined || reviewCount === null ? '' : ` (${reviewCount})`;
  return `${stars} ${numeric.toFixed(1)}${count}`;
}

app.get('/', (req, res) => {
  res.send('UpAlert bot backend running');
});

app.post('/notify', async (req, res) => {
  if (req.headers['x-api-secret'] !== process.env.API_SECRET) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    const { job = {}, score, matchedKeywords = [] } = req.body || {};

    const user = await client.users.fetch(process.env.DISCORD_USER_ID);

    const numericScore = Number(score);
    const color = Number.isFinite(numericScore) && numericScore >= 70 ? 0x57f287 : 0xfaa61a;

    const description = typeof job.description === 'string' ? job.description : '';

    const embed = new EmbedBuilder()
      .setTitle(valueOr(job.title, 'New job match'))
      .setColor(color)
      .addFields(
        { name: 'Match score', value: valueOr(score), inline: true },
        { name: 'Posted', value: valueOr(job.posted), inline: true },
        { name: 'Budget', value: valueOr(job.budget), inline: true },
        { name: 'Connects', value: valueOr(job.connects), inline: true },
        { name: 'Client spend', value: valueOr(job.clientSpend), inline: true },
        { name: 'Rating', value: buildStars(job.rating, job.reviewCount), inline: true },
        { name: 'Hire rate', value: valueOr(job.hireRate), inline: true },
        { name: 'Job success', value: valueOr(job.jobSuccess), inline: true },
        { name: 'Country', value: valueOr(job.country), inline: true },
        {
          name: 'Matched keywords',
          value: matchedKeywords.length ? matchedKeywords.join(', ') : 'N/A',
          inline: false,
        },
        {
          name: 'Description',
          value: description ? description.slice(0, 300) : 'N/A',
          inline: false,
        }
      );

    if (typeof job.url === 'string' && job.url) {
      embed.setURL(job.url);
    }

    await user.send({ embeds: [embed] });

    res.json({ success: true });
  } catch (error) {
    console.error('Failed to send notification:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`HTTP server listening on port ${PORT}`);
});
