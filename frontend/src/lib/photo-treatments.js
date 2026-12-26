const treatments = {
  "/assets/cafe-hero.webp": "/assets/mood/cafe-hero-warm.webp",
  "/assets/photos/art-table.jpg": "/assets/mood/art-table-warm.webp",
  "/assets/photos/painting-together.jpg": "/assets/mood/painting-together-warm.webp",
  "/assets/photos/cafe-moments.webp": "/assets/mood/cafe-moments-warm.webp",
  "/assets/photos/art-collection.jpg": "/assets/mood/art-collection-warm.webp",
  "/assets/photos/creative-workshop.jpg": "/assets/mood/creative-workshop-warm.webp",
  "/assets/posts/coconut-cloud.webp": "/assets/editorial/coconut-cloud.webp",
  "/assets/posts/fried-chicken-burger.webp": "/assets/editorial/fried-chicken-burger.webp",
  "/assets/posts/velvet-guava.webp": "/assets/editorial/velvet-guava.webp",
  "/assets/posts/alfredo-bianco.webp": "/assets/editorial/alfredo-bianco.webp",
  "/assets/editorial/toasted-sandwich.webp": "/assets/mood/toasted-sandwich-clean.webp",
};

export function treatedPhoto(source) {
  return treatments[source] || source;
}
