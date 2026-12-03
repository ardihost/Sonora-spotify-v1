const MUSICFAB_BASE = 'https://musicfab.io';
const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

function json(statusCode, payload) {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    },
    body: JSON.stringify(payload)
  };
}

function validateSpotifyUrl(value) {
  if (typeof value !== 'string' || value.length > 500) return false;

  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    const validHost = host === 'open.spotify.com' || host === 'spotify.com' || host === 'www.spotify.com';
    const validType = /^\/(track|album|playlist)\/[A-Za-z0-9]+/.test(url.pathname);
    return url.protocol === 'https:' && validHost && validType;
  } catch {
    return false;
  }
}

function pickTrack(item = {}) {
  const metadata = item.metadata || item;
  return {
    title: metadata.name || metadata.title || 'Unknown title',
    artist: metadata.artist || metadata.artists?.map?.(artist => artist.name || artist).join(', ') || 'Unknown artist',
    album: metadata.album || '',
    duration: metadata.duration || metadata.duration_ms || '',
    thumbnail: metadata.image || metadata.thumbnail || metadata.cover || '',
    download: metadata.download || item.download || item.url || ''
  };
}

function normalizeResponse(raw, spotifyUrl) {
  const root = raw?.data || raw;
  const path = new URL(spotifyUrl).pathname;
  const type = path.split('/')[1];

  if (type === 'track') {
    const metadata = root?.metadata || raw?.data?.metadata || root;
    const track = pickTrack(metadata);
    if (!track.title || track.title === 'Unknown title') {
      throw new Error('Metadata lagu tidak ditemukan dari penyedia API.');
    }
    return { type: 'track', ...track };
  }

  const sourceTracks = root?.tracks || root?.items || root?.data?.tracks || [];
  const tracks = Array.isArray(sourceTracks) ? sourceTracks.map(pickTrack) : [];
  const title = root?.name || root?.title || (type === 'album' ? 'Album Spotify' : 'Playlist Spotify');
  const artist = root?.artist || root?.artists?.map?.(a => a.name || a).join(', ') || '';

  if (!tracks.length && !title) {
    throw new Error('Data Spotify tidak lengkap dari penyedia API.');
  }

  return {
    type,
    title,
    artist,
    thumbnail: root?.image || root?.thumbnail || root?.cover || '',
    total: tracks.length,
    tracks
  };
}

exports.handler = async function handler(event) {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers: { 'Access-Control-Allow-Origin': '*' }, body: '' };
  }

  if (event.httpMethod !== 'POST') {
    return json(405, { message: 'Method tidak diizinkan.' });
  }

  let input;
  try {
    input = JSON.parse(event.body || '{}');
  } catch {
    return json(400, { message: 'Format request tidak valid.' });
  }

  const spotifyUrl = String(input.url || '').trim();
  if (!validateSpotifyUrl(spotifyUrl)) {
    return json(400, { message: 'Masukkan link Spotify track, album, atau playlist yang valid.' });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25000);

  try {
    const response = await fetch(`${MUSICFAB_BASE}/api/spotify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': USER_AGENT,
        'Referer': `${MUSICFAB_BASE}/`
      },
      body: JSON.stringify({ url: spotifyUrl }),
      signal: controller.signal
    });

    const rawText = await response.text();
    let raw;
    try {
      raw = JSON.parse(rawText);
    } catch {
      throw new Error('Penyedia API mengirim respons yang bukan JSON.');
    }

    if (!response.ok) {
      throw new Error(raw?.message || raw?.error || `Penyedia API merespons ${response.status}.`);
    }

    return json(200, normalizeResponse(raw, spotifyUrl));
  } catch (error) {
    const message = error.name === 'AbortError'
      ? 'Permintaan terlalu lama. Coba lagi beberapa saat.'
      : (error.message || 'Terjadi kesalahan saat mengambil data.');
    return json(502, { message });
  } finally {
    clearTimeout(timeout);
  }
};
