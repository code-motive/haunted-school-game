// SCORE · "midnight bell", the Haunted School intro. Chiptune, A dorian, 120 bpm, 6 bars = 12.0 s,
// cut to the film's cue table (one bar = 60 frames at 30 fps):
//   bars 1-2  the camera comes down on the sleeping school: a clock-tick hat, a creeping triangle
//             bass, a thin arpeggio; the ghost motif is stated once, quietly, in bar 2
//   bar 3     the bell: four bongs on the four beats (kick + low lead), as the windows light in waves
//   bar 4     the ghost rises and swoops: a chromatic climb in arp and bass, a snare roll to the downbeat
//   bars 5-6  the title: the motif returns an octave up on the downbeat (frame 240), its long note on
//             beat 3 lands with SCHOOL (frame 270); the answer climbs to the climax (D6) and buttons
//             home on beat 4 of bar 6, with the eyes' blink (frame 345)
// MOTIF: an upbeat arpeggio A-C-E that leans on F#, the dorian colour, and falls back to E. Developed:
// stated (bar 2), inverted as the bell (bar 3), sequenced on the dominant and left open on G# (bar 4),
// re-stated with a downbeat hit (bar 5), answered from the top (bar 6).
import type { Material } from "./music/compose";
import { filmScore } from "./score";

export const score = (): Material => ({
  style: "chiptune", title: "Haunted School · midnight bell", seed: 1313, mood: "mischief",
  bpm: 120, key: "A", mode: "dorian", meter: "4/4",
  moodControls: { energy: 0.5, warmth: 0.3, brightness: 0.55, tension: 0.7, space: 0.1 },
  swing: 0.5, dyn: [0.5, 0.78], tail: 0.6,
  levels: { lead: 3, arp: -3, snare: -3, hat: 12 },
  chords: {
    Am: { voicing: "[A3 C4 E4]", bass: "A2:1 r:.5 E2:.5 A2:1 G2:1" },
    D: { voicing: "[D4 F#4 A4]", bass: "D2:1 r:.5 A2:.5 D3:1 C3:1" },
    E: { voicing: "[E4 G#4 B4]", bass: "E2:.5 F2:.5 F#2:.5 G2:.5 G#2:.5 A2:.5 A#2:.5 B2:.5" },
  },
  motifs: {
    hush: "r:4",
    ghost: "r:.5 A4:.5 C5:.5 E5:.5 F#5:1.5 E5:.5",
    bell: "F#5:1 E5:1 C5:1 A4:1",
    rise: "r:.5 B4:.5 D5:.5 E5:.5 G#5:1.5 r:.5",
    ghostHit: "A5:1 C5:.5 E5:.5 F#5:1.5 E5:.5",
    answer: "D6:.5 C6:.5 A5:.5 F#5:.5 G#5:.5 B5:.5 A5:.5 r:.5",
    arpHush: "A4:.25 C5:.25 E5:.25 A5:.25 r:1 A4:.25 C5:.25 E5:.25 A5:.25 r:1",
    arpHushD: "A4:.25 D5:.25 F#5:.25 A5:.25 r:1 A4:.25 D5:.25 F#5:.25 A5:.25 r:1",
    arpBell: "A4:.25 C5:.25 E5:.25 C5:.25 A4:.25 C5:.25 E5:.25 C5:.25 A4:.25 C5:.25 E5:.25 C5:.25 A4:.25 C5:.25 E5:.25 C5:.25",
    arpClimb: "E4:.25 F4:.25 F#4:.25 G4:.25 G#4:.25 A4:.25 A#4:.25 B4:.25 C5:.25 C#5:.25 D5:.25 D#5:.25 E5:.25 F5:.25 F#5:.25 G#5:.25",
    arpTitle: "A4:.25 C5:.25 E5:.25 A5:.25 A4:.25 C5:.25 E5:.25 A5:.25 A4:.25 C5:.25 E5:.25 A5:.25 A4:.25 C5:.25 E5:.25 A5:.25",
    arpButton: "D5:.25 F#5:.25 A5:.25 F#5:.25 D5:.25 F#5:.25 A5:.25 F#5:.25 E5:.25 G#5:.25 B5:.25 G#5:.25 A5:.5 r:.5",
  },
  grooves: {
    tick: { hat: ["C4:1 C4:1 C4:1 C4:1"] },
    bong: { kick: ["C4:1 C4:1 C4:1 C4:1"], hat: ["r:.5 C4:.5 r:.5 C4:.5 r:.5 C4:.5 r:.5 C4:.5"] },
    roll: { kick: ["C4:1 r:3"], snare: ["C4:.5 C4:.5 C4:.5 C4:.5 C4:.25 C4:.25 C4:.25 C4:.25 C4:.25 C4:.25 C4:.25 C4:.25"] },
    title: {
      kick: ["C4:1 r:1 C4:1 r:1", "C4:1 r:.5 C4:.5 r:1 C4:.5 r:.5"],
      snare: ["r:1 C4:1 r:1 C4:1", "r:1 C4:1 r:1 C4:.5 r:.5"],
      hat: ["C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5", "C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 C4:.5 r:1"],
    },
  },
  sections: [
    { id: "night", kind: "verse", bars: 2, harmony: ["Am", "D"], groove: "tick", lead: ["hush", "ghost"], arp: ["arpHush", "arpHushD"], energy: 0.35 },
    { id: "strike", kind: "groove", bars: 1, harmony: ["Am"], groove: "bong", lead: ["bell"], arp: ["arpBell"], bass: "A2:1 A2:1 A2:1 A2:1", energy: 0.55 },
    { id: "swoop", kind: "build", bars: 1, harmony: ["E"], groove: "roll", lead: ["rise"], arp: ["arpClimb"], energy: 0.6 },
    { id: "title", kind: "hook", bars: 2, harmony: ["Am", "D:2 E:1 Am:1"], groove: "title", lead: ["ghostHit", "answer"], arp: ["arpTitle", "arpButton"],
      bass: ["A2:.5 A3:.5 A2:.5 A3:.5 A2:.5 A3:.5 G3:.5 E3:.5", "D3:.5 D2:.5 D3:.5 D2:.5 E2:.5 E3:.5 A2:.5 r:.5"], energy: 0.97 },
  ],
});

/** the film's audio: 6 bars at 120 bpm, exactly the film's 360 frames */
export const hauntedIntroScore = filmScore(score(), 30, 360);
