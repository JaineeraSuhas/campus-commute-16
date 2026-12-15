// Background image for each inner panel.
// Put the image files in public/backgrounds/ and set the path here, for example:
//   rider: "/backgrounds/rider.jpg"
// Leave a value as null to use the plain default. A dark overlay is added automatically so text stays readable.
export const PANEL_BACKGROUNDS: Record<"rider" | "driver" | "admin", string | null> = {
  rider: null,
  driver: null,
  admin: null,
};

// 0 = image shown as is, 1 = fully covered. Raise it if text is hard to read on a bright image.
export const PANEL_BACKGROUND_OVERLAY = 0.72;
