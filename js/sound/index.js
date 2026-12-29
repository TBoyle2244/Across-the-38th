// Starts the sound system and hands it to app.js, which is a plain script and can't import it.
import { createSound } from './kit.js';
import { SONGS, FX } from './sounds.js';
window.Sound = createSound({ key: 'relieved-of-command', songs: SONGS, fx: FX, gap: 30 });
window.playMusic();
