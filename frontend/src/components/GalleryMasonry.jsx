import { imageProps } from "@/lib/media";
import { useEffect, useRef, useState } from "react";
import { api } from "@/api";
import { Button } from "@/components/ui/button";
import { editorialGalleryPhotos, galleryPhotos } from "@/lib/photos";
import "./gallery-collage.css";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
export default function GalleryMasonry() {
  const [images, setImages] = useState([...galleryPhotos, ...editorialGalleryPhotos]),
    [active, setActive] = useState(null);
  const activePhotoButton = useRef(null);
  useEffect(() => {
    api("/public/gallery")
      .then((data) => {
        const photos = data.length ? data : galleryPhotos;
        const sources = new Set(photos.map((photo) => photo.image_url));
        setImages([...photos, ...editorialGalleryPhotos.filter((photo) => !sources.has(photo.image_url))]);
      })
      .catch(() => setImages([...galleryPhotos, ...editorialGalleryPhotos]));
  }, []);
  if (!images.length) return null;
  return (
    <section id="gallery" className="page-width gallery-section py-16 md:py-24" tabIndex={-1} aria-labelledby="gallery-heading">
      <div className="gallery-intro grid gap-5 md:grid-cols-2 md:items-end">
        <h2 id="gallery-heading" className="section-heading">
          The people.
          <br />
          <span className="accent-art gallery-lettering">
            <span className="sr-only">The paint. The place.</span>
            <img src="/assets/lettering/paint-place.svg" width="1139" height="120" alt="" loading="lazy" />
          </span>
        </h2>
        <p className="max-w-md text-lg text-muted-foreground">
          A few moments from the café. Finished canvases, coffee breaks, and
          room to make a little mess.
        </p>
      </div>
      <div className="gallery-collage">
        {Array.from({ length: Math.ceil(images.length / 5) }, (_, group) => (
          <div className="gallery-wall" key={group} data-count={Math.min(5, images.length - group * 5)}>
            {images.slice(group * 5, group * 5 + 5).map((image) => (
              <figure key={image.id}>
                <Button
                  variant="ghost"
                  className="gallery-photo block h-auto w-full overflow-hidden p-0"
                  aria-label={`View ${image.title || "café photograph"}`}
                  onClick={(event) => {
                    activePhotoButton.current = event.currentTarget;
                    setActive(image);
                  }}
                >
                  <img
                    {...imageProps(image.image_url)}
                    sizes="(max-width: 639px) 75vw, 40vw"
                    alt={image.alt || image.title || "Fourth Place café"}
                    loading="lazy"
                    decoding="async"
                    className="w-full object-cover"
                  />
                </Button>
                <figcaption>
                  {image.title}
                </figcaption>
              </figure>
            ))}
          </div>
        ))}
      </div>
      <Dialog
        open={Boolean(active)}
        onOpenChange={(value) => !value && setActive(null)}
      >
        <DialogContent
          className="sm:max-w-4xl"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            activePhotoButton.current?.focus({ preventScroll: true });
          }}
        >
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
