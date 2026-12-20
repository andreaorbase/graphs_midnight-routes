// Background music, sound effects, and the volume panel.

const AUDIO_PATH = "assets/audio/";

// Saved volumes (0 to 1). Music starts at 50%.
const volume = { music: 0.5, sfx: 0.8 };
try {
  const saved = JSON.parse(localStorage.getItem("midnightRouteVolume"));
  if (saved) Object.assign(volume, saved);
} catch (e) { /* storage not available: use defaults */ }

function saveVolume() {
  try { localStorage.setItem("midnightRouteVolume", JSON.stringify(volume)); } catch (e) {}
}

// ---------- Music ----------

const music = new Audio(AUDIO_PATH + "background_music.mp3");
music.loop = true;
music.volume = volume.music;

// Browsers only allow sound after the player clicks or presses a key,
// so the music starts on the first interaction.
function startMusic() {
  if (music.paused && volume.music > 0) music.play().catch(() => {});
}
document.addEventListener("pointerdown", startMusic);
document.addEventListener("keydown", startMusic);

// ---------- Sound effects ----------

const sfx = {};
for (const name of ["choose_stop", "algo_click", "win", "lose"]) {
  sfx[name] = new Audio(AUDIO_PATH + name + ".mp3");
  sfx[name].preload = "auto";
}

// Play a short sound. A copy is used so the same sound can overlap itself.
function playSfx(name) {
  if (volume.sfx === 0) return;
  const sound = sfx[name].cloneNode();
  sound.volume = volume.sfx;
  sound.play().catch(() => {});
}

// Engine plays while the jeepney is moving, then stops
const engine = new Audio(AUDIO_PATH + "engine.mp3");

function startEngine() {
  if (volume.sfx === 0) return;
  engine.volume = volume.sfx;
  engine.currentTime = 0;
  engine.play().catch(() => {});
}

function stopEngine() {
  engine.pause();
}

// ---------- Volume panel ----------

const soundPanel = document.getElementById("soundPanel");
const musicSlider = document.getElementById("musicVolume");
const sfxSlider = document.getElementById("sfxVolume");
const musicValue = document.getElementById("musicValue");
const sfxValue = document.getElementById("sfxValue");

function showVolumes() {
  musicSlider.value = Math.round(volume.music * 100);
  sfxSlider.value = Math.round(volume.sfx * 100);
  musicValue.textContent = musicSlider.value + "%";
  sfxValue.textContent = sfxSlider.value + "%";
}
showVolumes();

document.getElementById("soundButton").addEventListener("click", e => {
  e.stopPropagation();
  soundPanel.classList.toggle("hidden");
});

// Close the panel when clicking anywhere else
document.addEventListener("click", e => {
  if (!soundPanel.contains(e.target)) soundPanel.classList.add("hidden");
});

musicSlider.addEventListener("input", () => {
  volume.music = musicSlider.value / 100;
  music.volume = volume.music;
  if (volume.music === 0) music.pause();
  else startMusic();
  showVolumes();
  saveVolume();
});

sfxSlider.addEventListener("input", () => {
  volume.sfx = sfxSlider.value / 100;
  engine.volume = volume.sfx;
  showVolumes();
  saveVolume();
});

// Short preview so the player hears the new sound effect volume
sfxSlider.addEventListener("change", () => playSfx("choose_stop"));
