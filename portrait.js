// ============================================================================
// PHOTO PLAYLIST — Add or remove your photos here (10, 12, 15, 20, or more!)
// ============================================================================
// Put your image files inside the "Photos/" folder, then add an entry below:
//   { src: "Photos/your-photo.jpg", duration: 3.5 },
// "duration" is how many seconds each photo stays on screen before switching.
window.PORTRAIT_PLAYLIST = [
  { src: "Photos/photo1.jpeg", duration: 3.5 },
  { src: "Photos/photo2.jpeg", duration: 2.5 },
  { src: "Photos/photo3.jpeg", duration: 5.0 },
  { src: "Photos/photo4.jpeg", duration: 3.0 },
  { src: "Photos/photo5.jpeg", duration: 4.5 },
  { src: "Photos/photo6.jpeg", duration: 2.2 },
  { src: "Photos/photo7.jpeg", duration: 5.0 },
  { src: "Photos/photo8.jpeg", duration: 3.0 },
  { src: "Photos/photo9.jpeg", duration: 4.0 },
  { src: "Photos/photo10.jpeg", duration: 3.2 },
  { src: "Photos/photo11.jpeg", duration: 3.5 },
  { src: "Photos/photo12.jpeg", duration: 3.0 },
  { src: "Photos/photo13.jpeg", duration: 4.0 },
  { src: "Photos/photo14.jpeg", duration: 3.5 },
  { src: "Photos/photo15.jpeg", duration: 4.0 }
];

// Portrait animation settings (positions are 0..1 fractions of the photo).
window.PORTRAIT_SETTINGS = {
  eyes: [
    { x: 0.40, y: 0.36, w: 0.07, h: 0.04 },
    { x: 0.56, y: 0.36, w: 0.07, h: 0.04 }
  ],
  face: { x: 0.48, y: 0.45, w: 0.16, h: 0.28 },
  wind: { x: 1, y: -0.2 },
  body: [],
  hand: [],
  fingers: []
};
