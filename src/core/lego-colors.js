// LEGO colour palette (approximate sRGB values of official LEGO colours).
// Shared by the build-time model generator and the runtime material library.
export const LEGO_COLORS = {
  white:       { hex: 0xf2f3f2 },
  black:       { hex: 0x1d2125 },
  lbg:         { hex: 0xa0a5a9 },  // Light Bluish Gray
  dbg:         { hex: 0x6c6e68 },  // Dark Bluish Gray
  red:         { hex: 0xc91a09 },
  blue:        { hex: 0x0055bf },
  yellow:      { hex: 0xf2cd37 },
  orange:      { hex: 0xfe8a18 },
  green:       { hex: 0x237841 },
  brightGreen: { hex: 0x4b9f4a },
  darkGreen:   { hex: 0x184632 },
  sandGreen:   { hex: 0xa0bcac },
  lime:        { hex: 0xbbe90b },
  tan:         { hex: 0xe4cd9e },
  darkTan:     { hex: 0x958a73 },
  brown:       { hex: 0x582a12 },  // Reddish Brown
  azure:       { hex: 0x36aebf },  // Medium Azure
  darkAzure:   { hex: 0x078bc9 },
  turquoise:   { hex: 0x008f9b },  // Dark Turquoise
  magenta:     { hex: 0x923978 },
  lavender:    { hex: 0xac78ba },
  purple:      { hex: 0x3f3691 },
  pink:        { hex: 0xe4adc8 },
  transClear:  { hex: 0xfcfcfc, trans: true },
  transBlue:   { hex: 0xaeefec, trans: true },
  // BIOGLOW accents: emissive "bioluminescent" elements
  glowGreen:   { hex: 0x7dff6a, trans: true, glow: true },
  glowCyan:    { hex: 0x3df5ff, trans: true, glow: true },
  glowPink:    { hex: 0xff5fd2, trans: true, glow: true },
  glowYellow:  { hex: 0xf8f184, trans: true, glow: true },
};
