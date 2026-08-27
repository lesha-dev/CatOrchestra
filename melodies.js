// Melody data — same shape as JSON (see the format comment in game.js), just assigned to a
// global instead of fetched, so the game works when opened directly via file:// (fetch() of
// local JSON is blocked by CORS under file://, but plain <script> tags are not).
const MELODIES_DATA = {
  "melodies": [
    {
      "id": "round-a",
      "name": "Round A",
      "steps": [
        { "characterId": "char-0", "soundFile": "sounds/drum.wav",  "delayMs": 0,    "windowMs": 1500 },
        { "characterId": "char-1", "soundFile": "sounds/bass.wav",  "delayMs": 5000, "windowMs": 1500 },
        { "characterId": "char-2", "soundFile": "sounds/lead.wav",  "delayMs": 5000, "windowMs": 1500 },
        { "characterId": "char-3", "soundFile": "sounds/chime.wav", "delayMs": 5000, "windowMs": 1500 }
      ]
    },
    {
      "id": "round-b",
      "name": "Round B",
      "steps": [
        { "characterId": "char-2", "soundFile": "sounds/lead.wav",  "delayMs": 0,    "windowMs": 1500 },
        { "characterId": "char-0", "soundFile": "sounds/drum.wav",  "delayMs": 3000, "windowMs": 1500 },
        { "characterId": "char-3", "soundFile": "sounds/chime.wav", "delayMs": 5000, "windowMs": 1500 },
        { "characterId": "char-1", "soundFile": "sounds/bass.wav",  "delayMs": 200,  "windowMs": 1500 }
      ]
    }
  ]
};
