export type ArtistWork = { title: string; image: string; year?: string };
export type ArtistProfile = {
  slug: string;
  name: string;
  bio: string;
  portrait: string;
  works: ArtistWork[];
  note?: string;
};

export const ARTIST_PROFILES: ArtistProfile[] = [
  {
    slug: "mezgebu-tesema",
    name: "MEZGEBU TESEMA",
    bio: "A poetic pioneer who ushered in the era of abstract expressionism and revolutionized Ethiopian modern painting.",
    portrait: "/images/artist-mezgebu.webp",
    works: [
      { title: "The Rock", image: "/artworks/mezgebu-01.webp" },
      { title: "Dance", image: "/artworks/mezgebu-02.webp" },
      { title: "Gathering", image: "/artworks/mezgebu-03.webp" },
      { title: "Standing Stone", image: "/artworks/mezgebu-04.webp" },
      { title: "In the Field", image: "/artworks/mezgebu-05.webp" },
      { title: "Stone Country", image: "/artworks/mezgebu-06.webp" },
      { title: "Pillars", image: "/artworks/modern-rock.webp" },
      { title: "Golden Drapery", image: "/artworks/modern-light.webp" },
      { title: "Threshold", image: "/artworks/extra-03.webp" },
      { title: "Celebration of the Plain", image: "/artworks/extra-04.webp" },
      { title: "Folded Cloth", image: "/artworks/extra-06.webp" },
      { title: "Night City", image: "/artworks/extra-07.webp" },
      { title: "Stone Studies", image: "/artworks/extra-08.webp" },
      { title: "Standing Stone", image: "/artworks/extra-14.webp" },
      { title: "Blue Figure", image: "/artworks/extra-15.webp" },
    ],
  },
  {
    slug: "zerihun-yetmgeta",
    name: "ZERIHUN YETMGETA",
    bio: "The master artist whose iconic stained glass and patriotic canvases brought Ethiopian culture to the global stage.",
    portrait: "/images/artist-zerihun.webp",
    works: [
      { title: "Pillars of Light", image: "/artworks/modern-stained.webp" },
      { title: "Study I", image: "/artworks/zerihun-01.webp" },
      { title: "Study II", image: "/artworks/zerihun-02.webp" },
      { title: "The Shield and the Shadow", image: "/artworks/zerihun-03.webp" },
      { title: "Study III", image: "/artworks/zerihun-04.webp" },
      { title: "Study II", image: "/artworks/zerihun-02.webp" },
    ],
  },
  {
    slug: "julie-mehretu",
    name: "JULIE MEHRETU",
    bio: "An expressionist master whose large, emotionally charged canvases capture the vivid spirit and social landscape of contemporary Ethiopia.",
    portrait: "/images/artist-julie.webp",
    works: [],
    note: "Works by Julie Mehretu are being added to the collection. Meanwhile, explore the Curved Promenade in the gallery.",
  },
];

export function artistSlugFor(name: string) {
  return ARTIST_PROFILES.find((a) => a.name.toLowerCase() === name.toLowerCase())?.slug ?? null;
}