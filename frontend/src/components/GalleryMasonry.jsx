import { imageProps } from "@/lib/media";
import { useEffect, useState } from "react";
import { api } from "@/api";
import { Button } from "@/components/ui/button";
import { galleryPhotos } from "@/lib/photos";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
export default function GalleryMasonry() {
  const [images, setImages] = useState(galleryPhotos),
    [active, setActive] = useState(null);
  useEffect(() => {
    api("/public/gallery")
      .then((data) => setImages(data.length ? data : galleryPhotos))
      .catch(() => setImages(galleryPhotos));
  }, []);
  if (!images.length) return null;
  return (
    <section id="gallery" className="page-width py-16 md:py-24">
      <div className="mb-9 grid gap-5 md:grid-cols-2 md:items-end">
        <h2 className="section-heading">
          The people.
          <br />
          The paint. The place.
        </h2>
        <p className="max-w-md text-lg text-muted-foreground">
          A few moments from the café. Finished canvases, coffee breaks, and
          room to make a little mess.
        </p>
      </div>
      <div className="gallery-wall columns-1 gap-5 sm:columns-2 lg:columns-3">
        {images.map((image) => (
          <figure key={image.id} className="mb-6 break-inside-avoid">
            <Button
              variant="ghost"
              className="block h-auto w-full overflow-hidden rounded-xl p-0"
              aria-label={`View ${image.title || "café photograph"}`}
              onClick={() => setActive(image)}
            >
              <img
                {...imageProps(image.image_url)}
                sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw"
                alt={image.alt || image.title || "Fourth Place café"}
                loading="lazy"
                decoding="async"
                className="w-full object-cover"
              />
            </Button>
            <figcaption className="mt-2 text-sm text-muted-foreground">
              {image.title}
            </figcaption>
          </figure>
        ))}
      </div>
      <Dialog
        open={Boolean(active)}
        onOpenChange={(value) => !value && setActive(null)}
      >
        <DialogContent className="sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle>{active?.title || "Fourth Place"}</DialogTitle>
            <DialogDescription>
              {active?.caption || "A photograph from the café gallery."}
            </DialogDescription>
          </DialogHeader>
          {active && (
            <img
              {...imageProps(active.image_url)}
              sizes="90vw"
              alt={active.alt || active.title || "Fourth Place café"}
              className="max-h-[70svh] w-full object-contain"
            />
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
