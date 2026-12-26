import { imageProps } from "@/lib/media";
import { useEffect, useRef, useState } from "react";
import { Maximize2 } from "lucide-react";
import { api } from "@/api";
import { Button } from "@/components/ui/button";
import { editorialGalleryPhotos, galleryPhotos } from "@/lib/photos";
import { Lettering } from "@/components/Paint";
import "./gallery.css";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
export default function GalleryMasonry() {
  const [images, setImages] = useState([
      ...galleryPhotos,
      ...editorialGalleryPhotos,
    ]),
    [active, setActive] = useState(null);
  const activePhotoButton = useRef(null);
  useEffect(() => {
    api("/public/gallery")
      .then((data) => {
        const photos = data.length ? data : galleryPhotos;
        const sources = new Set(photos.map((photo) => photo.image_url));
        setImages([
          ...photos,
          ...editorialGalleryPhotos.filter(
            (photo) => !sources.has(photo.image_url),
          ),
        ]);
      })
      .catch(() => setImages([...galleryPhotos, ...editorialGalleryPhotos]));
  }, []);
  if (!images.length) return null;
  // The paintings on the wall lead the section when the gallery includes them.
  const feature =
    images.find((image) => image.id === "house-gallery") || images[0];
  const prints = images.filter((image) => image !== feature);
  function open(event, image) {
    activePhotoButton.current = event.currentTarget;
    setActive(image);
  }
  return (
    <section
      id="gallery"
      className="room gallery"
      tabIndex={-1}
      aria-labelledby="gallery-heading"
    >
      <div className="stage">
        <h2 id="gallery-heading" className="gallery-heading">
          <span className="display">The people.</span>{" "}
          <Lettering
            name="paint-place"
            stacked="paint-place-stacked"
            text="The paint. The place."
          />
        </h2>
        <div className="gallery-feature">
          <img
            {...imageProps(feature.image_url)}
            className="room-photo"
            sizes="(max-width: 860px) 100vw, 78vw"
            alt={feature.alt || feature.title || "Fourth Place café"}
            loading="lazy"
            decoding="async"
          />
          {/* The same heading in cream, cropped to the photograph. */}
          <div className="gallery-heading" aria-hidden="true">
            <span className="display">The people.</span>
            <Lettering name="paint-place" stacked="paint-place-stacked" />
          </div>
          <Button
            data-tone="glass-forest"
            className="action paint-glass gallery-feature-open"
            aria-label={`View ${feature.title || "café photograph"}`}
            onClick={(event) => open(event, feature)}
          >
            {feature.title || "View the photograph"}
            <Maximize2 className="action-icon" aria-hidden="true" />
          </Button>
        </div>
        <p className="lede gallery-text">
          A few moments from the café. Finished canvases, coffee breaks, and
          room to make a little mess.
        </p>
      </div>
      <div className="stage gallery-prints">
        {prints.map((image) => (
          <figure key={image.id}>
            <button
              type="button"
              aria-label={`View ${image.title || "café photograph"}`}
              onClick={(event) => open(event, image)}
            >
              <img
                {...imageProps(image.image_url)}
                sizes="(max-width: 860px) 50vw, 24vw"
                alt={image.alt || image.title || "Fourth Place café"}
                loading="lazy"
                decoding="async"
              />
            </button>
            <figcaption>{image.title}</figcaption>
          </figure>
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
