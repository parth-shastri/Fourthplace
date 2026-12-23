import { imageProps } from "@/lib/media";
import { useEffect, useState } from "react";
import {
  Search,
  SlidersHorizontal,
  BookOpen,
  X,
  Star,
  Flame,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";
import { menuPhotos, menuItemPhotos } from "@/lib/photos";
import { api } from "@/api";
import { menuSections, rupees } from "@/lib/site";
export default function Menu() {
  const [items, setItems] = useState([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [search, setSearch] = useState(""),
    [section, setSection] = useState("all"),
    [diet, setDiet] = useState("all"),
    [print, setPrint] = useState(null);
  async function load() {
    setLoading(true);
    setError("");
    try {
      setItems(await api("/menu"));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    load();
  }, []);
  const filtered = items.filter(
    (item) =>
      (section === "all" || item.section === section) &&
      (diet === "all" || item.dietary === diet) &&
      `${item.name} ${item.description}`
        .toLocaleLowerCase()
        .includes(search.toLocaleLowerCase()),
  );
  return (
    <div className="page-width py-12 md:py-18">
      <div className="menu-intro grid items-center gap-8 rounded-2xl p-6 md:grid-cols-[1fr_0.75fr] md:p-10">
        <div>
          <p className="accent-art menu-lettering mb-5">
            <span className="sr-only">Art, food, music</span>
            <img
              src="/assets/lettering/art-food-music.svg"
              width="837"
              height="120"
              alt=""
            />
          </p>
          <h1 className="text-5xl md:text-6xl">
            Find your usual.
            <br />
            Or try something new.
          </h1>
          <p className="mt-5 text-lg text-white/80">
            Coffee, food, and a few things to make with your hands.
          </p>
          <Button
            variant="outline"
            className="mt-7 border-white/30 bg-white/10 text-white hover:bg-white/20 hover:text-white"
            onClick={() => setPrint(section === "all" ? "hot-coffee" : section)}
          >
            <BookOpen />
            Printed menu
          </Button>
        </div>
        <img
          {...imageProps("/assets/photos/cafe-moments.webp")}
          alt="Coffee and sandwiches at Fourth Place"
          className="aspect-[4/3] w-full rounded-xl object-cover"
          fetchPriority="high"
        />
      </div>
      <div className="glass sticky top-22 z-20 mt-10 flex flex-wrap gap-3 rounded-xl p-3">
        <div className="relative min-w-48 flex-1">
          <Search className="absolute left-3 top-3 size-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Find a dish, drink, or ingredient"
            aria-label="Search the menu"
            className="bg-white/80 pl-9"
          />
        </div>
        <Select value={section} onValueChange={setSection}>
          <SelectTrigger className="w-full bg-white/80 sm:w-52">
            <SelectValue placeholder="Menu section" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All sections</SelectItem>
            {menuSections.map(([id, label]) => (
              <SelectItem key={id} value={id}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={diet} onValueChange={setDiet}>
          <SelectTrigger
            className="w-full bg-white/80 sm:w-44"
            aria-label="Dietary filter"
          >
            <SlidersHorizontal size={15} />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All dishes</SelectItem>
            <SelectItem value="vegetarian">Vegetarian</SelectItem>
            <SelectItem value="egg">Contains egg</SelectItem>
            <SelectItem value="non-vegetarian">Non-vegetarian</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
        <span>
          {loading
            ? "Loading the menu…"
            : `${filtered.length} ${filtered.length === 1 ? "item" : "items"}`}
        </span>
        <span>
          Food takes about 20 to 25 minutes. Ask our team about allergens.
        </span>
      </div>
      {error ? (
        <div role="alert" className="mt-10 rounded-xl border p-8">
          <h2 className="text-2xl">The menu could not load.</h2>
          <p className="mt-3 text-muted-foreground">{error}</p>
          <Button onClick={load} variant="outline" className="mt-5">
            <RefreshCw />
            Try again
          </Button>
        </div>
      ) : loading ? (
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {[1, 2, 3, 4].map((n) => (
            <Skeleton key={n} className="h-28 rounded-xl" />
          ))}
        </div>
      ) : !filtered.length ? (
        <div className="py-20 text-center">
          <h2 className="text-2xl">No items match those choices.</h2>
          <Button
            variant="link"
            onClick={() => {
              setSearch("");
              setDiet("all");
              setSection("all");
            }}
          >
            <X />
            Clear the filters
          </Button>
        </div>
      ) : (
        <div className="mt-12 space-y-14">
          {menuSections.map(([id, label]) => {
            const rows = filtered.filter((item) => item.section === id);
            const photo = rows.length > 1 ? menuPhotos[id] : null;
            if (!rows.length) return null;
            return (
              <section key={id} id={id} className="menu-section">
                <div className="mb-6 flex items-baseline justify-between gap-3 border-b-2 border-brand-sage pb-4">
                  <h2 className="text-3xl">{label}</h2>
                  <span className="text-sm text-muted-foreground">
                    {rows.length} {rows.length === 1 ? "item" : "items"}
                  </span>
                </div>
                <div
                  className={
                    photo
                      ? "grid items-start gap-6 lg:grid-cols-[280px_1fr]"
                      : ""
                  }
                >
                  {photo && (
                    <figure className="menu-photo overflow-hidden rounded-xl lg:sticky lg:top-44">
                      <img
                        {...imageProps(photo.src)}
                        sizes="(max-width: 1023px) 100vw, 280px"
                        alt={photo.alt}
                        loading="lazy"
                        decoding="async"
                        className="aspect-[16/10] w-full object-cover lg:aspect-[3/4]"
                      />
                      <figcaption className="bg-brand-forest px-5 py-4 text-sm text-white/90">
                        {photo.caption}
                      </figcaption>
                    </figure>
                  )}
                  <div className="grid gap-4 md:grid-cols-2">
                    {rows.map((item) => (
                      <Card
                        key={item.id}
                        className="menu-card gap-0 overflow-hidden py-0 shadow-none"
                      >
                        {(item.image_url || menuItemPhotos[item.name]) && (
                          <img
                            {...imageProps(
                              item.image_url || menuItemPhotos[item.name],
                            )}
                            alt={item.name}
                            loading="lazy"
                            className="aspect-[16/9] w-full object-cover"
                          />
                        )}
                        <CardContent className="menu-row p-5">
                          <div className="flex items-start justify-between gap-4">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <h3>{item.name}</h3>
                                {item.is_bestseller && (
                                  <Badge variant="secondary" className="gap-1">
                                    <Star
                                      size={11}
                                      className="fill-[#b48c48] text-[#8f6826]"
                                    />
                                    Bestseller
                                  </Badge>
                                )}
                                {item.is_spicy && (
                                  <Flame
                                    size={15}
                                    className="text-destructive"
                                    aria-label="Spicy"
                                  />
                                )}
                              </div>
                              {item.dietary && (
                                <span
                                  className="diet-mark mt-2"
                                  data-diet={item.dietary}
                                >
                                  {item.dietary === "egg"
                                    ? "Contains egg"
                                    : item.dietary === "non-vegetarian"
                                      ? "Non-vegetarian"
                                      : "Vegetarian"}
                                </span>
                              )}
                            </div>
                            <span className="numeric shrink-0 text-right text-lg font-medium">
                              {item.price_on_request ? (
                                <span className="text-sm font-normal">
                                  Ask at
                                  <br />
                                  the counter
                                </span>
                              ) : item.variants?.length > 0 &&
                                new Set(item.variants.map((v) => v.price))
                                  .size > 1 ? (
                                `${rupees(Math.min(...item.variants.map((v) => v.price)))}+`
                              ) : (
                                rupees(item.price)
                              )}
                            </span>
                          </div>
                          <p className="mt-3">{item.description}</p>
                          {item.variants?.length > 0 && (
                            <div className="mt-3 flex flex-wrap gap-2">
                              {item.variants.map((v) => (
                                <span
                                  key={v.name}
                                  className="rounded-md bg-[#e9eee6] px-2 py-1 text-xs text-muted-foreground"
                                >
                                  {v.name}
                                  {new Set(item.variants.map((v) => v.price))
                                    .size > 1
                                    ? ` ${rupees(v.price)}`
                                    : ""}
                                </span>
                              ))}
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      )}
      <Dialog
        open={Boolean(print)}
        onOpenChange={(value) => !value && setPrint(null)}
      >
        <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>The printed menu</DialogTitle>
            <DialogDescription>
              Browse the café menu, page by page.
            </DialogDescription>
          </DialogHeader>
          <div className="flex gap-2 overflow-x-auto pb-2">
            {menuSections.map(([id, label]) => (
              <Button
                key={id}
                size="sm"
                variant={print === id ? "default" : "outline"}
                onClick={() => setPrint(id)}
              >
                {label}
              </Button>
            ))}
          </div>
          {print && (
            <img
              {...imageProps(`/assets/menu/${print}.jpeg`)}
              sizes="(max-width: 767px) 100vw, 750px"
              alt={`${menuSections.find(([id]) => id === print)?.[1]} printed menu`}
              className="w-full"
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
