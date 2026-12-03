import rms from './rms.json';
export const RMS: number[] = rms as number[];
export const TOTAL = 13.54;
export type Cap = { s: number; e: number; t: string; who?: string };
export const CAPS: Cap[] = [{"s": 0.3, "e": 3.0, "t": "রহিম সকালে বাজারে গেল।"}, {"s": 3.3, "e": 6.0, "t": "রহিমা বলল, আজ\nতাড়াতাড়ি ফিরে এসো।", "who": "rahima"}, {"s": 6.5, "e": 10.0, "t": "রাতে ভাঙা বাড়ির\nকাছে কিছু একটা নড়ল।"}];
export const SPEAK: Record<string, [number, number][]> = {"rahima": [[3.3, 6.0]]};
export const SCENE_TAGS: { s: number; e: number; tag: string }[] = [];
export const SFX: [string, number, number][] = [];
