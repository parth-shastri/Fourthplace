import { imageProps } from "@/lib/media";
import { useEffect, useRef, useState } from "react";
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
import "./menu.css";
import { menuPhotos, menuItemPhotos } from "@/lib/photos";
import { api } from "@/api";
import { menuSections, rupees } from "@/lib/site";
const categories = [["all", "All sections"], ...menuSections];

function MenuEntry({ item }) {
  const prices = item.variants?.map((variant) => variant.price) ?? [];
  const range = new Set(prices).size > 1;
  const photo = item.image_url || menuItemPhotos[item.name];
  return (
    <li className="cafe-entry">
      {photo && (
        <img
          {...imageProps(photo)}
          sizes="80px"
          alt={item.name}
          loading="lazy"
        />
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-3">
          <h3>{item.name}</h3>
          <span className="cafe-leader" />
          <span className="numeric shrink-0 font-medium">
            {item.price_on_request ? (
              <span className="block text-right text-sm">
                Ask at
                <br />
                the counter
              </span>
            ) : range ? (
              `${rupees(Math.min(...prices))}+`
            ) : (
              rupees(item.price)
            )}
          </span>
        </div>
        {item.description && <p>{item.description}</p>}
        {prices.length > 0 && (
          <ul className="cafe-variants">
            {item.variants.map((variant) => (
              <li key={variant.name}>
                {variant.name}
                {range && ` ${rupees(variant.price)}`}
              </li>
            ))}
          </ul>
        )}
        {(item.dietary || item.is_bestseller || item.is_spicy) && (
          <div className="mt-2 flex flex-wrap items-center gap-3">
            {item.dietary && (
              <span className="cafe-diet-label" data-diet={item.dietary}>
                <svg
                  viewBox="0 0 16 16"
                  width="16"
                  height="16"
                  aria-hidden="true"
                  fill="currentColor"
                >
                  <rect
                    x="1"
                    y="1"
                    width="14"
                    height="14"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  />
                  {item.dietary === "egg" ? (
                    <path d="M8 3C6 3 4 7 4 9a4 4 0 0 0 8 0C12 7 10 3 8 3Z" />
                  ) : (
                    <circle cx="8" cy="8" r="4.25" />
                  )}
                </svg>
                {item.dietary === "egg"
                  ? "Contains egg"
                  : item.dietary === "non-vegetarian"
                    ? "Non-vegetarian"
                    : "Vegetarian"}
              </span>
            )}
            {item.is_bestseller && (
              <Badge variant="secondary" className="cafe-bestseller gap-1">
                <Star size={12} className="fill-current" /> Bestseller
              </Badge>
            )}
            {item.is_spicy && (
              <span className="flex items-center gap-1 text-xs text-destructive">
                <Flame size={15} />
                Spicy
              </span>
            )}
          </div>
        )}
      </div>
    </li>
  );
}

function MenuSection({ id, label, rows }) {
  const photo = menuPhotos[id];
  return (
    <section id={id} className="menu-section cafe-section">
      <h2>
        {label}
        <img src="/assets/botanical-sprig.svg" alt="" />
      </h2>
      <div className={photo ? "cafe-spread" : ""}>
        {photo && (
          <figure>
            <img
              {...imageProps(photo.src)}
              sizes="(max-width: 699px) 100vw, 320px"
              alt={photo.alt}
              loading="lazy"
              decoding="async"
            />
          </figure>
        )}
        <ul className={photo ? "" : "cafe-columns"}>
          {rows.map((item) => (
            <MenuEntry key={item.id} item={item} />
          ))}
        </ul>
      </div>
    </section>
  );
}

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
  const toolbar = useRef(null);
  const printButton = useRef(null);
  function showResults() {
    if (toolbar.current.getBoundingClientRect().top <= 100) {
      toolbar.current.parentElement.scrollIntoView({
        block: "start",
        behavior: "instant",
      });
    }
  }
  function chooseSection(id) {
    setSection(id);
    showResults();
  }
  return (
    <div className="page-width menu-page">
      <div className="cafe-cover">
        <div>
          <h1>Menu</h1>
          <span
            className="cafe-script"
            role="img"
            aria-label="Art, food, music"
          />
        </div>
        {["cold-coffee", "burgers", "pasta"].map((id) => (
          <figure key={id}>
            <img
              {...imageProps(menuPhotos[id].src)}
              sizes="(max-width: 699px) 35vw, 25vw"
              alt={menuPhotos[id].alt}
              fetchPriority="high"
            />
            <figcaption>{menuPhotos[id].caption}</figcaption>
          </figure>
        ))}
      </div>
      <div className="cafe-book">
        <div className="cafe-tools paint-glass" ref={toolbar}>
          <div className="cafe-search relative min-w-0">
            <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                showResults();
              }}
              type="search"
              placeholder="Find a dish, drink, or ingredient"
              aria-label="Search the menu"
              className="pl-11"
            />
          </div>
          <Select value={section} onValueChange={chooseSection}>
            <SelectTrigger aria-label="Menu section" className="cafe-category">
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
          <Select
            value={diet}
            onValueChange={(value) => {
              setDiet(value);
              showResults();
            }}
          >
            <SelectTrigger className="cafe-diet" aria-label="Dietary filter">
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
          <Button
            ref={printButton}
            aria-haspopup="dialog"
            aria-label="Printed menu"
            className="cafe-print"
            onClick={() => setPrint(section === "all" ? "hot-coffee" : section)}
          >
            <BookOpen /> <span>Printed menu</span>
          </Button>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
          <span role="status">
            {loading
              ? "Loading the menu…"
              : `${filtered.length} ${filtered.length === 1 ? "item" : "items"}`}
          </span>
          <span>
            Food takes about 20 to 25 minutes. Ask our team about allergens.
          </span>
        </div>
        <div className="cafe-pages">
          <nav aria-label="Menu sections" className="cafe-index">
            {categories.map(([id, label]) => (
              <Button
                key={id}
                variant="ghost"
                aria-pressed={section === id}
                onClick={() => chooseSection(id)}
              >
                {label}
              </Button>
            ))}
          </nav>
          <div className="min-w-0">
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
              menuSections.map(([id, label]) => {
                const rows = filtered.filter((item) => item.section === id);
                return rows.length ? (
                  <MenuSection key={id} id={id} label={label} rows={rows} />
                ) : null;
              })
            )}
          </div>
        </div>
      </div>
      <Dialog
        open={Boolean(print)}
        onOpenChange={(value) => !value && setPrint(null)}
      >
        <DialogContent
          className="max-h-[90svh] grid-cols-1 overflow-y-auto sm:max-w-3xl"
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            event.currentTarget.querySelector('[aria-pressed="true"]')?.focus();
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            printButton.current?.focus();
          }}
        >
          <DialogHeader>
            <DialogTitle>The printed menu</DialogTitle>
            <DialogDescription>
              Browse the café menu, page by page.
            </DialogDescription>
          </DialogHeader>
          <div className="flex gap-2 overflow-x-auto p-1">
            {menuSections.map(([id, label]) => (
              <Button
                key={id}
                size="sm"
                aria-pressed={print === id}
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
