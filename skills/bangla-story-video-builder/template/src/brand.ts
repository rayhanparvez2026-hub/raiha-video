// Page/channel name shown as a small watermark pill at the top of every frame.
// Leave empty ('') for NO watermark. Example: export const PAGE_NAME = 'আমার পেজ';
export const PAGE_NAME = '';
// Background music (procedural, no copyright), made by `node gen-sfx.mjs`:
//   'drone' = dark, low horror drone (default, best for ghost stories)
//   'pad'   = warm calm pad (for normal stories)
//   'none'  = no background music
export const MUSIC: 'drone' | 'pad' | 'none' = 'drone';
// A soft "tick" at every scene change. OFF by default: a beep that belongs to nothing on screen sounds random.
// Sound must come from something the viewer SEES (see SKILL.md, step 5d). Set true only if you want that UI-style blip.
export const SCENE_TICK = false;
