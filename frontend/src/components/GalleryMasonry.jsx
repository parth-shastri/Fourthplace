import { useEffect, useState } from "react";
import { api } from "@/api";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
export default function GalleryMasonry() {
  const [images, setImages] = useState([]),
    [active, setActive] = useState(null);
  useEffect(() => {
    api("/public/gallery")
      .then(setImages)
      .catch(() => setImages([]));
  }, []);
  if (!images.length) return null;
  return (
    <section className="page-width py-14">
      <h2 className="section-heading mb-8">Around Fourth Place.</h2>
      <div className="columns-1 gap-5 sm:columns-2 lg:columns-3">
        {images.map((image) => (
          <figure key={image.id} className="mb-6 break-inside-avoid">
            <Button
              variant="ghost"
              className="block h-auto w-full overflow-hidden rounded-xl p-0"
              aria-label={`View ${image.title || "café photograph"}`}
              onClick={() => setActive(image)}
            >
              <img
                src={image.image_url}
                alt={image.title || "Fourth Place café"}
                loading="lazy"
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
              src={active.image_url}
              alt={active.title || "Fourth Place café"}
              className="max-h-[70svh] w-full object-contain"
            />
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
