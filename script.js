/* =========================================================
   Wavely – Music Player
   ========================================================= */

// ---------- Playlist (replace src with your own files, e.g. "songs/track.mp3") ----------
const songs = [
  { title: "Neon Dreams",    artist: "SoundHelix", src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3", c1: "#7c3aed", c2: "#ec4899" },
  { title: "Ocean Drive",    artist: "SoundHelix", src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3", c1: "#0ea5e9", c2: "#22d3ee" },
  { title: "Golden Hour",    artist: "SoundHelix", src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3", c1: "#f97316", c2: "#facc15" },
  { title: "Midnight Bloom", artist: "SoundHelix", src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3", c1: "#10b981", c2: "#3b82f6" },
  { title: "Velvet Sky",     artist: "SoundHelix", src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3", c1: "#e11d48", c2: "#8b5cf6" },
  { title: "Electric Pulse", artist: "SoundHelix", src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3", c1: "#6366f1", c2: "#14b8a6" }
];

// ---------- Elements ----------
const $ = (id) => document.getElementById(id);
const audio      = $("audio");
const titleEl    = $("title");
const artistEl   = $("artist");
const infoEl     = document.querySelector(".info");
const playBtn    = $("play");
const playIcon   = $("play-icon");
const prevBtn    = $("prev");
const nextBtn    = $("next");
const shuffleBtn = $("shuffle");
const repeatBtn  = $("repeat");
const autoBtn    = $("autoplay");
const speedBtn   = $("speed");
const muteBtn    = $("mute");
const volIcon    = $("vol-icon");
const progress   = $("progress");
const volume     = $("volume");
const currentEl  = $("current");
const durationEl = $("duration");
const vinylWrap  = document.querySelector(".vinyl-wrap");
const eqEl       = $("eq");
const listEl     = $("playlist");
const countEl    = $("count");

// ---------- State ----------
let index = 0;
let shuffle = false;
let repeatOne = false;
let autoplay = true;
let isSeeking = false;
const history = [];
const durations = [];
const speeds = [1, 1.25, 1.5, 2, 0.75];
let speedIdx = 0;
let favorites = JSON.parse(localStorage.getItem("wavely-favs") || "[]");

// ---------- Helpers ----------
const fmt = (s) => {
  if (!isFinite(s)) return "0:00";
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
};
const setFill = (el) => {
  el.style.setProperty("--fill", ((el.value - el.min) / (el.max - el.min)) * 100 + "%");
};
const icon = (name) => `<svg class="ico"><use href="#i-${name}"/></svg>`;

// ---------- Playlist rendering ----------
function renderPlaylist() {
  countEl.textContent = `${songs.length} songs`;
  listEl.innerHTML = "";

  songs.forEach((song, i) => {
    const li = document.createElement("li");
    li.tabIndex = 0;
    li.style.animationDelay = `${i * 70}ms`;
    li.innerHTML = `
      <div class="thumb" style="--a:${song.c1};--b:${song.c2}">
        ${icon("music")}
        <div class="mini-eq"><i></i><i></i><i></i></div>
      </div>
      <div class="meta"><strong>${song.title}</strong><small>${song.artist}</small></div>
      <span class="dur" id="dur-${i}">--:--</span>
      <button class="fav ${favorites.includes(i) ? "on" : ""}" aria-label="Favourite" title="Favourite">${icon("heart")}</button>
    `;

    li.addEventListener("click", () => { pushHistory(); loadSong(i); play(); });
    li.addEventListener("keydown", (e) => { if (e.key === "Enter") { pushHistory(); loadSong(i); play(); } });

    li.querySelector(".fav").addEventListener("click", (e) => {
      e.stopPropagation();
      const btn = e.currentTarget;
      if (favorites.includes(i)) favorites = favorites.filter((n) => n !== i);
      else favorites.push(i);
      btn.classList.toggle("on");
      localStorage.setItem("wavely-favs", JSON.stringify(favorites));
    });

    listEl.appendChild(li);

    // Load each track's duration for the list
    const probe = new Audio();
    probe.preload = "metadata";
    probe.src = song.src;
    probe.addEventListener("loadedmetadata", () => {
      durations[i] = probe.duration;
      $(`dur-${i}`).textContent = fmt(probe.duration);
    });
  });
}

function highlightCurrent() {
  [...listEl.children].forEach((li, i) => {
    li.classList.toggle("current", i === index);
    li.classList.toggle("is-playing", i === index && !audio.paused);
  });
  const active = listEl.children[index];
  if (active) active.scrollIntoView({ block: "nearest", behavior: "smooth" });
}

// ---------- Core playback ----------
function loadSong(i) {
  index = (i + songs.length) % songs.length;
  const song = songs[index];

  audio.src = song.src;
  audio.playbackRate = speeds[speedIdx];

  titleEl.textContent = song.title;
  artistEl.textContent = song.artist;
  document.title = `${song.title} · Wavely`;

  // animate text swap
  infoEl.classList.remove("swap");
  void infoEl.offsetWidth;
  infoEl.classList.add("swap");

  // theme colours (smooth via @property transition)
  document.documentElement.style.setProperty("--c1", song.c1);
  document.documentElement.style.setProperty("--c2", song.c2);
  document.querySelector('meta[name="theme-color"]').content = song.c1;

  progress.value = 0; setFill(progress);
  currentEl.textContent = "0:00";
  durationEl.textContent = durations[index] ? fmt(durations[index]) : "0:00";

  highlightCurrent();
  updateMediaSession();
}

function play()  { audio.play().catch(() => {}); }
function pause() { audio.pause(); }
function togglePlay() { audio.paused ? play() : pause(); }

function pushHistory() { history.push(index); if (history.length > 50) history.shift(); }

function nextSong() {
  pushHistory();
  if (shuffle && songs.length > 1) {
    let r;
    do { r = Math.floor(Math.random() * songs.length); } while (r === index);
    loadSong(r);
  } else {
    loadSong(index + 1);
  }
  play();
}

function prevSong() {
  if (audio.currentTime > 3) { audio.currentTime = 0; return; }
  if (shuffle && history.length) loadSong(history.pop());
  else loadSong(index - 1);
  play();
}

// ---------- Audio events ----------
audio.addEventListener("play", () => {
  playIcon.innerHTML = '<use href="#i-pause"/>';
  vinylWrap.classList.add("playing");
  eqEl.classList.add("on");
  highlightCurrent();
});
audio.addEventListener("pause", () => {
  playIcon.innerHTML = '<use href="#i-play"/>';
  vinylWrap.classList.remove("playing");
  eqEl.classList.remove("on");
  highlightCurrent();
});
audio.addEventListener("loadedmetadata", () => {
  durations[index] = audio.duration;
  durationEl.textContent = fmt(audio.duration);
});
audio.addEventListener("timeupdate", () => {
  if (!audio.duration || isSeeking) return;
  progress.value = (audio.currentTime / audio.duration) * 100;
  setFill(progress);
  currentEl.textContent = fmt(audio.currentTime);
});
audio.addEventListener("ended", () => {
  if (repeatOne) { audio.currentTime = 0; play(); }
  else if (autoplay) nextSong();
  else { audio.currentTime = 0; pause(); }
});
audio.addEventListener("error", () => {
  artistEl.textContent = "⚠ Could not load this song (check your connection)";
});

// ---------- Seek bar ----------
progress.addEventListener("input", () => {
  isSeeking = true;
  setFill(progress);
  if (audio.duration) currentEl.textContent = fmt((progress.value / 100) * audio.duration);
});
progress.addEventListener("change", () => {
  if (audio.duration) audio.currentTime = (progress.value / 100) * audio.duration;
  isSeeking = false;
});

// ---------- Volume ----------
function updateVolumeIcon() {
  const name = audio.muted || audio.volume === 0 ? "mute" : audio.volume < 0.5 ? "vol-low" : "vol";
  volIcon.innerHTML = `<use href="#i-${name}"/>`;
}
volume.addEventListener("input", () => {
  audio.volume = +volume.value;
  audio.muted = false;
  setFill(volume);
  updateVolumeIcon();
  localStorage.setItem("wavely-volume", volume.value);
});
muteBtn.addEventListener("click", () => {
  audio.muted = !audio.muted;
  updateVolumeIcon();
});

// ---------- Buttons ----------
playBtn.addEventListener("click", togglePlay);
nextBtn.addEventListener("click", nextSong);
prevBtn.addEventListener("click", prevSong);

shuffleBtn.addEventListener("click", () => { shuffle = !shuffle; shuffleBtn.classList.toggle("on", shuffle); });
repeatBtn.addEventListener("click", () => { repeatOne = !repeatOne; repeatBtn.classList.toggle("on", repeatOne); });
autoBtn.addEventListener("click", () => { autoplay = !autoplay; autoBtn.classList.toggle("on", autoplay); });

speedBtn.addEventListener("click", () => {
  speedIdx = (speedIdx + 1) % speeds.length;
  audio.playbackRate = speeds[speedIdx];
  speedBtn.textContent = speeds[speedIdx] + "×";
});

// ---------- Keyboard shortcuts ----------
document.addEventListener("keydown", (e) => {
  if (e.target.tagName === "INPUT" && e.target.type !== "range") return;
  switch (e.code) {
    case "Space":      e.preventDefault(); togglePlay(); break;
    case "ArrowRight": audio.currentTime = Math.min(audio.duration || 0, audio.currentTime + 5); break;
    case "ArrowLeft":  audio.currentTime = Math.max(0, audio.currentTime - 5); break;
    case "ArrowUp":    e.preventDefault(); volume.value = Math.min(1, +volume.value + 0.05); volume.dispatchEvent(new Event("input")); break;
    case "ArrowDown":  e.preventDefault(); volume.value = Math.max(0, +volume.value - 0.05); volume.dispatchEvent(new Event("input")); break;
    case "KeyN": nextSong(); break;
    case "KeyP": prevSong(); break;
    case "KeyM": muteBtn.click(); break;
    case "KeyS": shuffleBtn.click(); break;
    case "KeyR": repeatBtn.click(); break;
    case "KeyA": autoBtn.click(); break;
  }
});

// ---------- Media keys / lock-screen controls ----------
function updateMediaSession() {
  if (!("mediaSession" in navigator)) return;
  const s = songs[index];
  navigator.mediaSession.metadata = new MediaMetadata({ title: s.title, artist: s.artist, album: "Wavely" });
  navigator.mediaSession.setActionHandler("play", play);
  navigator.mediaSession.setActionHandler("pause", pause);
  navigator.mediaSession.setActionHandler("previoustrack", prevSong);
  navigator.mediaSession.setActionHandler("nexttrack", nextSong);
}

// ---------- Init ----------
(function init() {
  const savedVol = localStorage.getItem("wavely-volume");
  if (savedVol !== null) volume.value = savedVol;
  audio.volume = +volume.value;
  setFill(volume);
  setFill(progress);
  updateVolumeIcon();
  renderPlaylist();
  loadSong(0);
})();