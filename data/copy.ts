export const SITE = {
  name: "EYETA",
  title: "Museum of art Addis Ababa",
  heroKicker: "MUSEUM OF",
  heroTitle: "ART IN ADDIS",
  book: "BOOK A TOUR",
  menu: "MENU",
  about: "ABOUT",
  reservation: "RESERVATION",
} as const;

export const ABOUT = {
  title: "ABOUT",
  kicker: "ETHIOPIAN ART AND ARTISTS RECOGINTION EXHIBITIONS",
  body: "Where we celebrate art, artists and creative works, see the elegant of the old art fused with modern simplicity. connect with like minded people and experts, we also have prepare music & coffee to elevate your touring experience.",
  badges: ["TRIP ADVISOR", "BEST EVENTS", "ART STORE", "QUALITY PRINTS AND ARTEFACTS"],
  ctas: ["START BOOKING", "EXPERIANCE THE VIBE"],
  storyTitle: "OUR STORY",
  story:
    "Founded with a passion for art & excellence in Ethiopia our journey began in the heart of Addis . Over years, it evolved into a large exhibitions and galleries, to celebrate artful mastery, creative works and strong devotion of our great artists.",
} as const;

export const ARTISTS = [
  { name: "MEZGEBU TESEMA", bio: "A poetic pioneer who ushered in the era of abstract expressionism and revolutionized Ethiopian modern painting." },
  { name: "ZERIHUN YETMGETA", bio: "The master artist whose iconic stained glass and patriotic canvases brought Ethiopian culture to the global stage." },
  { name: "JULIE MEHRETU", bio: "An expressionist master whose large, emotionally charged canvases capture the vivid spirit and social landscape of contemporary Ethiopia." },
] as const;

export const RESERVATION = {
  title: "BOOK A TOUR",
  kicker: "RESERVATION",
  confirmation:
    "Selam! We are thrilled to confirm your booking and welcome you to the vibrant world of Ethiopian art. Prepare to be inspired by a collection that captures the soul of our culture, from traditional hues to contemporary strokes. Please present this message at the reception—we look forward to sharing our masterpieces with you.",
  submit: "FILL OUT THE FORM",
} as const;

export const HINTS = {
  walk: ["WASD OR ARROWS TO WALK · DRAG TO LOOK · DOUBLE-CLICK FOR MOUSE LOOK", "CLICK AN ARTWORK TO LOOK CLOSER"],
  walkTouch: ["DRAG LEFT/RIGHT TO LOOK · DRAG UP/DOWN TO WALK", "TAP AN ARTWORK TO LOOK CLOSER"],
  inspect: ["CLICK THE ARTWORK TO OPEN IT", "ESC OR CLICK AWAY TO STEP BACK"],
  inspectTouch: ["TAP THE ARTWORK TO OPEN IT", "TAP AWAY TO STEP BACK"],
} as const;