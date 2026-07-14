/* =========================================================
   AURORA MUSIC PLAYER — JavaScript
   ========================================================= */

/* ---------- Songs data ---------- */
const songs = [
  { title: "Midnight Pulse",     artist: "Aria Vega",     src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3", cover: "https://picsum.photos/seed/aurora1/500/500.jpg" },
  { title: "Velvet Horizon",     artist: "Lumen Drift",   src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3", cover: "https://picsum.photos/seed/aurora2/500/500.jpg" },
  { title: "Neon Mirage",        artist: "Echo Sable",    src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3", cover: "https://picsum.photos/seed/aurora3/500/500.jpg" },
  { title: "Crimson Tide",       artist: "Nova Reign",    src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3", cover: "https://picsum.photos/seed/aurora4/500/500.jpg" },
  { title: "Aurora Borealis",    artist: "Stellar Wave",  src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3", cover: "https://picsum.photos/seed/aurora5/500/500.jpg" },
  { title: "Solar Flare",        artist: "Indigo Skye",   src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3", cover: "https://picsum.photos/seed/aurora6/500/500.jpg" },
  { title: "Lunar Echo",         artist: "Phoenix Lane",  src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3", cover: "https://picsum.photos/seed/aurora7/500/500.jpg" },
  { title: "Electric Bloom",     artist: "Vesper Cole",   src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3", cover: "https://picsum.photos/seed/aurora8/500/500.jpg" }
];

/* ---------- State ---------- */
const state = {
  currentIndex: 0,
  isPlaying: false,
  isShuffle: false,
  repeatMode: 'off', // 'off' | 'all' | 'one'
  isMuted: false,
  volume: 0.7,
  prevVolume: 0.7,
  favorites: new Set(),
  recentlyPlayed: [],
  theme: 'dark',
  isMiniPlayer: false,
  isSeeking: false,
  filteredSongs: [...songs],
};

/* ---------- DOM ---------- */
const $ = (id) => document.getElementById(id);
const audio = $('audio');
const els = {
  playlist: $('playlist'),
  recentList: $('recentList'),
  songCount: $('songCount'),
  emptyState: $('emptyState'),
  searchInput: $('searchInput'),
  coverImg: $('coverImg'),
  albumCover: $('albumCover'),
  equalizer: $('equalizer'),
  songTitle: $('songTitle'),
  artistName: $('artistName'),
  topbarTitle: $('topbarTitle'),
  progressBar: $('progressBar'),
  progressFilled: $('progressFilled'),
  progressBuffer: $('progressBuffer'),
  progressHandle: $('progressHandle'),
  currentTime: $('currentTime'),
  totalDuration: $('totalDuration'),
  playPauseBtn: $('playPauseBtn'),
  prevBtn: $('prevBtn'),
  nextBtn: $('nextBtn'),
  shuffleBtn: $('shuffleBtn'),
  repeatBtn: $('repeatBtn'),
  repeatBadge: $('repeatBadge'),
  muteBtn: $('muteBtn'),
  volumeSlider: $('volumeSlider'),
  volumeFilled: $('volumeFilled'),
  volumeHandle: $('volumeHandle'),
  volumeValue: $('volumeValue'),
  favoriteBtn: $('favoriteBtn'),
  themeToggle: $('themeToggle'),
  miniPlayerBtn: $('miniPlayerBtn'),
  miniPlayer: $('miniPlayer'),
  miniCover: $('miniCover'),
  miniTitle: $('miniTitle'),
  miniArtist: $('miniArtist'),
  miniProgress: $('miniProgress'),
  miniPlayPause: $('miniPlayPause'),
  miniPrev: $('miniPrev'),
  miniNext: $('miniNext'),
  miniClose: $('miniClose'),
  playerCard: $('playerCard'),
  playerGlow: $('playerGlow'),
  toast: $('toast'),
  sidebar: $('sidebar'),
  sidebarClose: $('sidebarClose'),
  sidebarOverlay: $('sidebarOverlay'),
  menuBtn: $('menuBtn'),
};

/* ---------- Utilities ---------- */
const fmtTime = (s) => {
  if (!s || isNaN(s) || !isFinite(s)) return '0:00';
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60).toString().padStart(2, '0');
  return `${m}:${sec}`;
};

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

let toastTimer;
const toast = (msg) => {
  els.toast.textContent = msg;
  els.toast.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.remove('visible'), 2200);
};

/* ---------- LocalStorage ---------- */
const STORAGE_KEY = 'aurora-player-state';

function saveState() {
  try {
    const data = {
      currentIndex: state.currentIndex,
      currentTime: audio.currentTime || 0,
      volume: state.volume,
      isMuted: state.isMuted,
      theme: state.theme,
      favorites: [...state.favorites],
      recentlyPlayed: state.recentlyPlayed,
      isShuffle: state.isShuffle,
      repeatMode: state.repeatMode,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (e) { /* ignore */ }
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const data = JSON.parse(raw);
    state.currentIndex = data.currentIndex ?? 0;
    state.volume = data.volume ?? 0.7;
    state.prevVolume = state.volume;
    state.isMuted = data.isMuted ?? false;
    state.theme = data.theme ?? 'dark';
    state.favorites = new Set(data.favorites || []);
    state.recentlyPlayed = data.recentlyPlayed || [];
    state.isShuffle = data.isShuffle ?? false;
    state.repeatMode = data.repeatMode ?? 'off';
    state._savedTime = data.currentTime || 0;
  } catch (e) { /* ignore */ }
}

/* ---------- Theme ---------- */
function applyTheme(theme) {
  state.theme = theme;
  document.documentElement.setAttribute('data-theme', theme);
  saveState();
}

function toggleTheme() {
  applyTheme(state.theme === 'dark' ? 'light' : 'dark');
  toast(`${state.theme === 'dark' ? 'Dark' : 'Light'} mode`);
}

/* ---------- Playlist rendering ---------- */
function renderPlaylist() {
  const list = state.filteredSongs;
  els.songCount.textContent = list.length;
  els.emptyState.hidden = list.length !== 0;
  els.playlist.innerHTML = '';

  list.forEach((song) => {
    const realIndex = songs.indexOf(song);
    const isActive = realIndex === state.currentIndex;
    const isFav = state.favorites.has(realIndex);

    const item = document.createElement('div');
    item.className = 'playlist-item';
    if (isActive) {
      item.classList.add('active');
      if (!state.isPlaying) item.classList.add('paused');
    }
    if (isFav) item.classList.add('is-fav');
    item.setAttribute('role', 'listitem');
    item.dataset.index = realIndex;

    item.innerHTML = `
      <div class="playlist-thumb">
        <img src="${song.cover}" alt="" loading="lazy">
        <div class="playing-indicator"><span></span><span></span><span></span></div>
      </div>
      <div class="playlist-meta">
        <div class="playlist-title">${song.title}</div>
        <div class="playlist-artist">${song.artist}</div>
      </div>
      <div class="playlist-side" style="display:flex;align-items:center;gap:6px;">
        <span class="playlist-fav">♥</span>
        <span class="playlist-duration">--:--</span>
      </div>
    `;

    item.addEventListener('click', () => playSong(realIndex, true));
    els.playlist.appendChild(item);
  });

  updatePlaylistDurations();
}

function updatePlaylistDurations() {
  songs.forEach((song, idx) => {
    if (song._duration) {
      const el = els.playlist.querySelector(`[data-index="${idx}"] .playlist-duration`);
      if (el) el.textContent = fmtTime(song._duration);
      return;
    }
    const tmp = new Audio();
    tmp.preload = 'metadata';
    tmp.src = song.src;
    tmp.addEventListener('loadedmetadata', () => {
      song._duration = tmp.duration;
      const el = els.playlist.querySelector(`[data-index="${idx}"] .playlist-duration`);
      if (el) el.textContent = fmtTime(tmp.duration);
    }, { once: true });
  });
}

/* ---------- Recently played ---------- */
function renderRecent() {
  if (state.recentlyPlayed.length === 0) {
    els.recentList.innerHTML = '<div class="recent-empty">Your recent tracks will appear here</div>';
    return;
  }
  els.recentList.innerHTML = '';
  state.recentlyPlayed.slice(0, 5).forEach((idx) => {
    const song = songs[idx];
    if (!song) return;
    const item = document.createElement('div');
    item.className = 'recent-item';
    item.innerHTML = `
      <div class="recent-thumb"><img src="${song.cover}" alt=""></div>
      <div class="recent-meta">
        <div class="recent-title">${song.title}</div>
        <div class="recent-artist">${song.artist}</div>
      </div>
    `;
    item.addEventListener('click', () => playSong(idx, true));
    els.recentList.appendChild(item);
  });
}

function addToRecent(idx) {
  state.recentlyPlayed = state.recentlyPlayed.filter((i) => i !== idx);
  state.recentlyPlayed.unshift(idx);
  state.recentlyPlayed = state.recentlyPlayed.slice(0, 5);
  renderRecent();
}

/* ---------- Search ---------- */
function handleSearch(e) {
  const q = e.target.value.trim().toLowerCase();
  if (!q) {
    state.filteredSongs = [...songs];
  } else {
    state.filteredSongs = songs.filter(
      (s) => s.title.toLowerCase().includes(q) || s.artist.toLowerCase().includes(q)
    );
  }
  renderPlaylist();
}

/* ---------- Load & Play ---------- */
function loadSong(index, autoplay = false) {
  state.currentIndex = index;
  const song = songs[index];

  els.songTitle.classList.add('fade');
  els.artistName.classList.add('fade');
  els.albumCover.classList.add('fade-out');

  setTimeout(() => {
    els.coverImg.src = song.cover;
    els.songTitle.textContent = song.title;
    els.artistName.textContent = song.artist;
    els.topbarTitle.textContent = song.title;

    els.miniCover.src = song.cover;
    els.miniTitle.textContent = song.title;
    els.miniArtist.textContent = song.artist;

    els.songTitle.classList.remove('fade');
    els.artistName.classList.remove('fade');
    els.albumCover.classList.remove('fade-out');
  }, 250);

  audio.src = song.src;
  audio.load();

  updateFavoriteBtn();

  document.querySelectorAll('.playlist-item').forEach((el) => {
    el.classList.remove('active', 'paused');
    if (Number(el.dataset.index) === index) el.classList.add('active');
  });

  if (autoplay) {
    play();
  } else {
    if (state._savedTime && state._savedTime > 0 && index === state.currentIndex) {
      audio.addEventListener('loadedmetadata', () => {
        audio.currentTime = state._savedTime;
        state._savedTime = 0;
      }, { once: true });
    }
  }
}

function playSong(index, autoplay = true) {
  state.currentIndex = index;
  loadSong(index, autoplay);
  addToRecent(index);
  saveState();
}

function play() {
  audio.play().then(() => {
    state.isPlaying = true;
    updatePlayUI();
    addToRecent(state.currentIndex);
  }).catch((err) => {
    state.isPlaying = false;
    updatePlayUI();
  });
}

function pause() {
  audio.pause();
  state.isPlaying = false;
  updatePlayUI();
}

function togglePlay() {
  if (!audio.src) { playSong(state.currentIndex, true); return; }
  if (state.isPlaying) pause(); else play();
}

function updatePlayUI() {
  if (state.isPlaying) {
    els.playPauseBtn.classList.add('playing');
    els.playPauseBtn.setAttribute('aria-label', 'Pause');
    els.albumCover.classList.add('playing');
    els.albumCover.classList.remove('paused');
    els.equalizer.classList.add('playing');
    els.miniPlayPause.classList.add('playing');
    document.querySelectorAll('.playlist-item.active').forEach((el) => el.classList.remove('paused'));
  } else {
    els.playPauseBtn.classList.remove('playing');
    els.playPauseBtn.setAttribute('aria-label', 'Play');
    els.albumCover.classList.remove('playing');
    els.albumCover.classList.add('paused');
    els.equalizer.classList.remove('playing');
    els.miniPlayPause.classList.remove('playing');
    document.querySelectorAll('.playlist-item.active').forEach((el) => el.classList.add('paused'));
  }
}

/* ---------- Next / Prev / Shuffle / Repeat ---------- */
function nextSong(auto = false) {
  let next;
  if (state.repeatMode === 'one' && auto) {
    audio.currentTime = 0;
    play();
    return;
  }
  if (state.isShuffle) {
    do {
      next = Math.floor(Math.random() * songs.length);
    } while (next === state.currentIndex && songs.length > 1);
  } else {
    next = (state.currentIndex + 1) % songs.length;
  }
  if (auto && state.repeatMode === 'off' && next === 0 && state.currentIndex === songs.length - 1 && !state.isShuffle) {
    pause();
    audio.currentTime = 0;
    return;
  }
  playSong(next, true);
}

function prevSong() {
  if (audio.currentTime > 3) {
    audio.currentTime = 0;
    return;
  }
  const prev = (state.currentIndex - 1 + songs.length) % songs.length;
  playSong(prev, true);
}

function toggleShuffle() {
  state.isShuffle = !state.isShuffle;
  els.shuffleBtn.classList.toggle('active', state.isShuffle);
  els.shuffleBtn.setAttribute('aria-pressed', state.isShuffle);
  toast(state.isShuffle ? 'Shuffle on' : 'Shuffle off');
  saveState();
}

function cycleRepeat() {
  const modes = ['off', 'all', 'one'];
  const idx = modes.indexOf(state.repeatMode);
  state.repeatMode = modes[(idx + 1) % modes.length];
  els.repeatBtn.classList.toggle('active', state.repeatMode !== 'off');
  els.repeatBtn.setAttribute('data-mode', state.repeatMode);
  els.repeatBtn.setAttribute('aria-pressed', state.repeatMode !== 'off');
  toast(`Repeat: ${state.repeatMode}`);
  saveState();
}

/* ---------- Progress / Seek ---------- */
function updateProgress() {
  if (!audio.duration || isNaN(audio.duration)) return;
  const pct = (audio.currentTime / audio.duration) * 100;
  if (!state.isSeeking) {
    els.progressFilled.style.width = pct + '%';
    els.progressHandle.style.left = pct + '%';
    els.progressBar.setAttribute('aria-valuenow', Math.round(pct));
  }
  els.currentTime.textContent = fmtTime(audio.currentTime);
  els.miniProgress.style.width = pct + '%';

  if (Math.floor(audio.currentTime) % 2 === 0) saveState();
}

function seekToPct(pct) {
  pct = clamp(pct, 0, 100);
  els.progressFilled.style.width = pct + '%';
  els.progressHandle.style.left = pct + '%';
  if (audio.duration && !isNaN(audio.duration)) {
    audio.currentTime = (pct / 100) * audio.duration;
  }
}

function getEventX(e) {
  return e.touches ? e.touches[0].clientX : e.clientX;
}

function getBarPct(e, bar) {
  const rect = bar.getBoundingClientRect();
  const x = getEventX(e) - rect.left;
  return clamp((x / rect.width) * 100, 0, 100);
}

function startSeek(e) {
  state.isSeeking = true;
  els.progressBar.classList.add('dragging');
  seekToPct(getBarPct(e, els.progressBar));
  e.preventDefault();
}

function moveSeek(e) {
  if (!state.isSeeking) return;
  seekToPct(getBarPct(e, els.progressBar));
}

function endSeek() {
  if (state.isSeeking) {
    state.isSeeking = false;
    els.progressBar.classList.remove('dragging');
    saveState();
  }
}

/* ---------- Volume ---------- */
function setVolume(v, fromInput = false) {
  v = clamp(v, 0, 1);
  state.volume = v;
  if (v > 0) state.prevVolume = v;
  audio.volume = v;
  state.isMuted = v === 0;
  updateVolumeUI();
  if (!fromInput) saveState();
}

function updateVolumeUI() {
  const pct = state.volume * 100;
  els.volumeFilled.style.width = pct + '%';
  els.volumeHandle.style.left = pct + '%';
  els.volumeSlider.setAttribute('aria-valuenow', Math.round(pct));
  els.volumeValue.textContent = Math.round(pct);
  els.muteBtn.setAttribute('data-vol',
    state.isMuted ? 'muted' : (state.volume < 0.5 ? 'low' : 'high'));
}

function toggleMute() {
  if (state.isMuted) {
    setVolume(state.prevVolume || 0.7);
    toast('Unmuted');
  } else {
    state.prevVolume = state.volume;
    setVolume(0);
    toast('Muted');
  }
  saveState();
}

/* ---------- Favorite ---------- */
function toggleFavorite() {
  const idx = state.currentIndex;
  if (state.favorites.has(idx)) {
    state.favorites.delete(idx);
    els.favoriteBtn.classList.remove('active');
    els.favoriteBtn.setAttribute('aria-pressed', 'false');
    toast('Removed from favorites');
  } else {
    state.favorites.add(idx);
    els.favoriteBtn.classList.add('active', 'bump');
    els.favoriteBtn.setAttribute('aria-pressed', 'true');
    toast('Added to favorites');
    setTimeout(() => els.favoriteBtn.classList.remove('bump'), 500);
  }
  renderPlaylist();
  saveState();
}

function updateFavoriteBtn() {
  const isFav = state.favorites.has(state.currentIndex);
  els.favoriteBtn.classList.toggle('active', isFav);
  els.favoriteBtn.setAttribute('aria-pressed', isFav);
}

/* ---------- Mini Player ---------- */
function toggleMiniPlayer(force = null) {
  state.isMiniPlayer = force !== null ? force : !state.isMiniPlayer;
  els.miniPlayer.classList.toggle('visible', state.isMiniPlayer);
  els.miniPlayer.setAttribute('aria-hidden', !state.isMiniPlayer);
}

/* ---------- Sidebar (mobile) ---------- */
function toggleSidebar(open) {
  els.sidebar.classList.toggle('open', open);
  els.sidebarOverlay.classList.toggle('visible', open);
}

/* ---------- Keyboard shortcuts ---------- */
function handleKeyboard(e) {
  const tag = (e.target.tagName || '').toLowerCase();
  if (tag === 'input' || tag === 'textarea') return;

  switch (e.key) {
    case ' ':
      e.preventDefault();
      togglePlay();
      break;
    case 'ArrowRight':
      e.preventDefault();
      nextSong();
      break;
    case 'ArrowLeft':
      e.preventDefault();
      prevSong();
      break;
    case 'ArrowUp':
      e.preventDefault();
      setVolume(Math.min(1, state.volume + 0.05));
      toast(`Volume: ${Math.round(state.volume * 100)}%`);
      break;
    case 'ArrowDown':
      e.preventDefault();
      setVolume(Math.max(0, state.volume - 0.05));
      toast(`Volume: ${Math.round(state.volume * 100)}%`);
      break;
    case 'm': case 'M':
      toggleMute();
      break;
    case 's': case 'S':
      toggleShuffle();
      break;
    case 'r': case 'R':
      cycleRepeat();
      break;
    case 'f': case 'F':
      toggleFavorite();
      break;
    case 't': case 'T':
      toggleTheme();
      break;
  }
}

/* ---------- Event listeners ---------- */
function bindEvents() {
  els.playPauseBtn.addEventListener('click', togglePlay);
  els.prevBtn.addEventListener('click', prevSong);
  els.nextBtn.addEventListener('click', () => nextSong(false));
  els.shuffleBtn.addEventListener('click', toggleShuffle);
  els.repeatBtn.addEventListener('click', cycleRepeat);
  els.favoriteBtn.addEventListener('click', toggleFavorite);
  els.muteBtn.addEventListener('click', toggleMute);

  els.miniPlayPause.addEventListener('click', togglePlay);
  els.miniPrev.addEventListener('click', prevSong);
  els.miniNext.addEventListener('click', () => nextSong(false));
  els.miniClose.addEventListener('click', () => toggleMiniPlayer(false));
  els.miniPlayerBtn.addEventListener('click', () => toggleMiniPlayer());

  els.themeToggle.addEventListener('click', toggleTheme);
  els.searchInput.addEventListener('input', handleSearch);

  els.menuBtn.addEventListener('click', () => toggleSidebar(true));
  els.sidebarClose.addEventListener('click', () => toggleSidebar(false));
  els.sidebarOverlay.addEventListener('click', () => toggleSidebar(false));

  audio.addEventListener('timeupdate', updateProgress);
  audio.addEventListener('loadedmetadata', () => {
    els.totalDuration.textContent = fmtTime(audio.duration);
  });
  audio.addEventListener('ended', () => nextSong(true));
  audio.addEventListener('progress', () => {
    if (audio.buffered.length > 0 && audio.duration) {
      const pct = (audio.buffered.end(audio.buffered.length - 1) / audio.duration) * 100;
      els.progressBuffer.style.width = pct + '%';
    }
  });
  audio.addEventListener('error', () => {
    toast('Could not load audio. Check your connection.');
  });

  els.progressBar.addEventListener('mousedown', startSeek);
  els.progressBar.addEventListener('touchstart', startSeek, { passive: false });
  document.addEventListener('mousemove', moveSeek);
  document.addEventListener('touchmove', moveSeek, { passive: false });
  document.addEventListener('mouseup', endSeek);
  document.addEventListener('touchend', endSeek);

  els.progressBar.addEventListener('click', (e) => {
    if (!state.isSeeking) seekToPct(getBarPct(e, els.progressBar));
  });

  let isVolDragging = false;
  const startVol = (e) => {
    isVolDragging = true;
    const pct = getBarPct(e, els.volumeSlider);
    setVolume(pct / 100);
  };
  const moveVol = (e) => {
    if (!isVolDragging) return;
    const pct = getBarPct(e, els.volumeSlider);
    setVolume(pct / 100);
  };
  const endVol = () => {
    if (isVolDragging) {
      isVolDragging = false;
      saveState();
    }
  };
  els.volumeSlider.addEventListener('mousedown', startVol);
  els.volumeSlider.addEventListener('touchstart', startVol, { passive: false });
  document.addEventListener('mousemove', moveVol);
  document.addEventListener('touchmove', moveVol, { passive: false });
  document.addEventListener('mouseup', endVol);
  document.addEventListener('touchend', endVol);
  els.volumeSlider.addEventListener('click', (e) => {
    if (!isVolDragging) setVolume(getBarPct(e, els.volumeSlider) / 100);
  });

  document.addEventListener('keydown', handleKeyboard);
  window.addEventListener('beforeunload', saveState);
}

/* ---------- Init ---------- */
function init() {
  loadState();
  applyTheme(state.theme);
  bindEvents();

  setVolume(state.volume);
  els.shuffleBtn.classList.toggle('active', state.isShuffle);
  els.shuffleBtn.setAttribute('aria-pressed', state.isShuffle);
  els.repeatBtn.classList.toggle('active', state.repeatMode !== 'off');
  els.repeatBtn.setAttribute('data-mode', state.repeatMode);

  renderPlaylist();
  renderRecent();

  loadSong(state.currentIndex, false);

  if (state._savedTime && state._savedTime > 0) {
    audio.addEventListener('loadedmetadata', () => {
      try { audio.currentTime = state._savedTime; } catch (e) {}
      state._savedTime = 0;
    }, { once: true });
  }

  setTimeout(() => toast('Welcome to Aurora — press Space to play'), 600);
}

document.addEventListener('DOMContentLoaded', init);