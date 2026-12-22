const express = require('express');
const cors = require('cors');
const { Innertube, UniversalCache } = require('youtubei.js');

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 4000;

let ytPromise = null;
async function getYT() {
  if (!ytPromise) {
    ytPromise = Innertube.create({
      cache: new UniversalCache(false),
      generate_session_locally: true,
    });
  }
  return ytPromise;
}

function extractVideoId(input) {
  if (!input) return null;
  const trimmed = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  const match = trimmed.match(
    /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/|music\.youtube\.com\/watch\?v=)([a-zA-Z0-9_-]{11})/
  );
  return match ? match[1] : null;
}

function sanitizeFilename(name) {
  return (name || 'storm-track')
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '')
    .trim()
    .slice(0, 80);
}

function formatMusicItem(item) {
  const id = item.id || item.video_id;
  if (!id) return null;
  const title = item.title?.text || item.title || 'Unknown Title';
  const artist =
    item.artists?.map((a) => a.name).join(', ') ||
    item.author?.name ||
    'Unknown Artist';
  const duration = item.duration?.text || '0:00';
  const durationSeconds = item.duration?.seconds || 0;
  const thumbnails = item.thumbnails || item.thumbnail?.contents || [];
  const thumbnail =
    thumbnails[thumbnails.length - 1]?.url ||
    `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

  return {
    id,
    title,
    artist,
    album: item.album?.name || 'YouTube Music',
    duration,
    durationSeconds,
    thumbnail,
    url: `https://music.youtube.com/watch?v=${id}`,
  };
}

function formatVideoItem(item) {
  const id = item.id || item.video_id;
  if (!id) return null;
  const title = item.title?.text || item.title || 'Unknown Title';
  const artist = item.author?.name || 'YouTube';
  const duration = item.duration?.text || '0:00';
  const durationSeconds = item.duration?.seconds || 0;
  const thumbnails = item.thumbnails || [];
  const thumbnail =
    thumbnails[thumbnails.length - 1]?.url ||
    `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

  return {
    id,
    title,
    artist,
    album: 'YouTube',
    duration,
    durationSeconds,
    thumbnail,
    url: `https://www.youtube.com/watch?v=${id}`,
  };
}

app.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'STORM MUSIC Backend', version: '1.0.0' });
});

// Search YouTube Music or YouTube
app.get('/api/search', async (req, res) => {
  try {
    const q = String(req.query.q || '').trim();
    const mode = String(req.query.mode || 'music');
    if (!q) {
      return res.status(400).json({ error: 'Query parameter q is required' });
    }

    const yt = await getYT();

    // If user pasted a direct YouTube / YT Music URL (Y2mate portal mode)
    const directId = extractVideoId(q);
    if (directId) {
      const info = await yt.getBasicInfo(directId);
      const details = info.basic_info;
      return res.json({
        results: [
          {
            id: directId,
            title: details.title || 'Unknown Title',
            artist: details.author || 'YouTube',
            album: 'Direct Link',
            duration: details.duration
              ? `${Math.floor(details.duration / 60)}:${String(
                  details.duration % 60
                ).padStart(2, '0')}`
              : '0:00',
            durationSeconds: details.duration || 0,
            thumbnail:
              details.thumbnail?.[details.thumbnail.length - 1]?.url ||
              `https://i.ytimg.com/vi/${directId}/hqdefault.jpg`,
            url: `https://music.youtube.com/watch?v=${directId}`,
          },
        ],
      });
    }

    let results = [];
    if (mode === 'music') {
      const search = await yt.music.search(q, { type: 'song' });
      const contents = search.results || search.songs?.contents || [];
      results = contents.map(formatMusicItem).filter(Boolean).slice(0, 20);
    }

    if (results.length === 0) {
      const ytSearch = await yt.search(q, { type: 'video' });
      results = (ytSearch.videos || [])
        .map(formatVideoItem)
        .filter(Boolean)
        .slice(0, 20);
    }

    res.json({ results });
  } catch (err) {
    console.error('Search error:', err);
    res.status(500).json({ error: err.message || 'Search failed' });
  }
});

// Resolve top match for Advance Batch Downloader
app.get('/api/resolve', async (req, res) => {
  try {
    const q = String(req.query.q || '').trim();
    if (!q) return res.status(400).json({ error: 'Query q is required' });

    const yt = await getYT();
    const directId = extractVideoId(q);
    if (directId) {
      const info = await yt.getBasicInfo(directId);
      const details = info.basic_info;
      return res.json({
        track: {
          id: directId,
          title: details.title || q,
          artist: details.author || 'YouTube',
          durationSeconds: details.duration || 0,
          thumbnail:
            details.thumbnail?.[details.thumbnail.length - 1]?.url ||
            `https://i.ytimg.com/vi/${directId}/hqdefault.jpg`,
        },
      });
    }

    // Prefer YT Music song match, fallback to YT video
    const musicSearch = await yt.music.search(q, { type: 'song' });
    const songs = (musicSearch.results || musicSearch.songs?.contents || [])
      .map(formatMusicItem)
      .filter(Boolean);

    if (songs.length > 0) {
      // Exact title match priority
      const lower = q.toLowerCase();
      const exact = songs.find((s) => s.title.toLowerCase() === lower);
      return res.json({ track: exact || songs[0] });
    }

    const ytSearch = await yt.search(q, { type: 'video' });
    const videos = (ytSearch.videos || []).map(formatVideoItem).filter(Boolean);
    if (videos.length > 0) {
      return res.json({ track: videos[0] });
    }

    res.status(404).json({ error: `No match found for "${q}"` });
  } catch (err) {
    console.error('Resolve error:', err);
    res.status(500).json({ error: err.message || 'Resolve failed' });
  }
});

async function pipeAudio(videoId, res, asAttachment) {
  const yt = await getYT();
  const info = await yt.getBasicInfo(videoId);
  const title = sanitizeFilename(info.basic_info?.title || videoId);

  const format = info.chooseFormat({
    type: 'audio',
    quality: 'best',
    format: 'mp4',
  });

  if (!format) {
    return res.status(404).json({ error: 'No audio stream available' });
  }

  const streamUrl = format.decipher(yt.session.player);
  const upstream = await fetch(streamUrl, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    },
  });

  if (!upstream.ok || !upstream.body) {
    return res.status(502).json({ error: 'Upstream audio fetch failed' });
  }

  res.setHeader('Content-Type', format.mime_type?.split(';')[0] || 'audio/mp4');
  if (upstream.headers.get('content-length')) {
    res.setHeader('Content-Length', upstream.headers.get('content-length'));
  }
  if (asAttachment) {
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${title}.m4a"`
    );
  } else {
    res.setHeader('Accept-Ranges', 'bytes');
  }

  const reader = upstream.body.getReader();
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    res.write(Buffer.from(value));
  }
  res.end();
}

app.get('/api/stream', async (req, res) => {
  try {
    const id = extractVideoId(String(req.query.id || ''));
    if (!id) return res.status(400).json({ error: 'Valid video id required' });
    await pipeAudio(id, res, false);
  } catch (err) {
    console.error('Stream error:', err);
    if (!res.headersSent) {
      res.status(500).json({ error: err.message || 'Stream failed' });
    }
  }
});

app.get('/api/download', async (req, res) => {
  try {
    const id = extractVideoId(String(req.query.id || ''));
    if (!id) return res.status(400).json({ error: 'Valid video id required' });
    await pipeAudio(id, res, true);
  } catch (err) {
    console.error('Download error:', err);
    if (!res.headersSent) {
      res.status(500).json({ error: err.message || 'Download failed' });
    }
  }
});

app.listen(PORT, () => {
  console.log(`STORM MUSIC Backend running on http://localhost:${PORT}`);
});
