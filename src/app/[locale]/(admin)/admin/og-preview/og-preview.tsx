"use client";

import { useState } from "react";
import {
  OgImage,
  OG_IMAGE_HEIGHT,
  OG_IMAGE_WIDTH,
  type OgImageContent,
} from "~/components/og/og-image";

type PreviewOption = {
  id: string;
  label: string;
  path?: string;
  content: OgImageContent;
};

const pageOptions: PreviewOption[] = [
  {
    id: "home",
    label: "Home page",
    path: "/",
    content: {
      title: "Photography gear made easy",
      subtitle: "sharplyphoto.com",
      titleAlignment: "center",
    },
  },
  {
    id: "search-cameras",
    label: "Camera search",
    path: "/search?q=compact+full-frame",
    content: {
      title: "“compact full-frame”",
      subtitle:
        "Search for “compact full-frame” and other gear on sharplyphoto.com.",
    },
  },
  {
    id: "tag-page",
    label: "Tag page",
    path: "/tags/wildlife",
    content: {
      title: "Wildlife photography gear",
      subtitle: "Browse photography gear for wildlife photography.",
    },
  },
  {
    id: "nikon-z-lenses",
    label: "Nikon Z lenses",
    path: "/browse/nikon/lenses/z",
    content: {
      title: "Nikon Z Lenses",
      subtitle: "Explore Nikon Z mount lenses on Sharply.",
    },
  },
  {
    id: "nikon-z-cameras",
    label: "Nikon Z cameras",
    path: "/browse/nikon/cameras/z",
    content: {
      title: "Nikon Z Cameras",
      subtitle: "Explore Nikon Z mount cameras on Sharply.",
    },
  },
  {
    id: "canon-rf-lenses",
    label: "Canon RF lenses",
    path: "/browse/canon/lenses/rf",
    content: {
      title: "Canon RF Lenses",
      subtitle: "Explore Canon RF mount lenses on Sharply.",
    },
  },
  {
    id: "sony-fe-cameras",
    label: "Sony FE cameras",
    path: "/browse/sony/cameras/e",
    content: {
      title: "Sony FE Cameras",
      subtitle: "Explore Sony FE mount cameras on Sharply.",
    },
  },
  {
    id: "shared-list",
    label: "Shared gear list",
    path: "/list/sample-kit",
    content: {
      title: "Everyday carry kit",
      subtitle: "Shared by Alex Morgan",
    },
  },
  {
    id: "editorial-review",
    label: "Editorial gear review",
    path: "/reviews/sharply-e2e-seed-review",
    content: {
      title: "Nikon Z6III Review",
      subtitle:
        "A responsive hybrid camera with the speed and stabilization to handle demanding shoots.",
    },
  },
  {
    id: "news-article",
    label: "News article",
    path: "/news/example-article",
    content: {
      title: "New camera announcement",
      subtitle: "What photographers need to know about the latest release.",
    },
  },
  {
    id: "learn-article",
    label: "Learn article",
    path: "/learn/example-article",
    content: {
      title: "Understanding the exposure triangle",
      subtitle:
        "Learn how aperture, shutter speed, and ISO work together in a photograph.",
    },
  },
  {
    id: "compare-tools",
    label: "Gear comparison",
    path: "/compare?i=nikon-z6iii&i=canon-eos-r6-mark-ii",
    content: {
      title: "Nikon Z6III vs\nCanon EOS R6 Mark II",
      subtitle: "Compare gear side-by-side",
    },
  },
  {
    id: "exif-viewer",
    label: "EXIF viewer",
    path: "/exif-viewer",
    content: {
      title: "Shutter Count & EXIF Viewer",
      subtitle: "Inspect EXIF metadata and track shutter count history",
    },
  },
  {
    id: "instagram-post-builder",
    label: "Instagram post builder",
    path: "/instagram-post-builder",
    content: {
      title: "Instagram Post Builder",
      subtitle: "Create Instagram posts with multiple images",
    },
  },
];

const selectStyle =
  "mt-2 h-11 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function OgImagePreview() {
  const [selectedId, setSelectedId] = useState("search-cameras");
  const selected =
    pageOptions.find((option) => option.id === selectedId) ?? pageOptions[0]!;

  return (
    <div className="-mx-4 w-[calc(100%+2rem)] max-w-none space-y-6 pb-12 pt-3">
      <div className="flex flex-col justify-between gap-5 border-b px-4 pb-6 md:flex-row md:items-end">
        <div>
          <p className="text-muted-foreground text-xs font-semibold tracking-[0.2em] uppercase">
            Sharply / Social previews
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">
            OG image preview
          </h1>
          <p className="text-muted-foreground mt-2 max-w-2xl text-sm leading-6">
            A minimal black and white card with a soft gray dither texture.
            Title and subtitle change with the page.
          </p>
        </div>
        <div className="w-full shrink-0 md:w-72">
          <label className="block text-sm font-medium" htmlFor="og-preview-page">
            Preview page
          </label>
          <select
            id="og-preview-page"
            className={selectStyle}
            value={selected.id}
            onChange={(event) => setSelectedId(event.target.value)}
          >
            {pageOptions.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <section className="space-y-3 px-4">
        <div className="max-w-full overflow-x-auto">
          <div style={{ width: OG_IMAGE_WIDTH, height: OG_IMAGE_HEIGHT }}>
            <OgImage
              {...selected.content}
              fontFamily="var(--font-archivo), sans-serif"
            />
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>
            {OG_IMAGE_WIDTH} × {OG_IMAGE_HEIGHT} · actual Open Graph canvas size
          </span>
          {selected.path ? <code>{selected.path}</code> : null}
        </div>
      </section>
    </div>
  );
}
