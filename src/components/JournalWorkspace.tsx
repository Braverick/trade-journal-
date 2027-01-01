"use client";

import Link from "next/link";
import { useMemo, useRef, useState, useTransition } from "react";
import {
  CalendarDays,
  ImagePlus,
  Plus,
  Search,
  Sparkles,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { JournalEditor } from "@/components/editor/JournalEditor";
import {
  deleteJournalEntry,
  upsertJournalEntry,
} from "@/lib/actions/core-actions";

type Entry = {
  id: string;
  date: Date;
  title: string;
  content: string;
  mood: string | null;
  tags: string;
  imagePaths: string;
};

function FilePreview({ file }: { file: File }) {
  const [url] = useState(() => URL.createObjectURL(file));
  return (
    <div className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-border bg-muted">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt={file.name} className="h-full w-full object-cover" />
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-2 opacity-0 transition-opacity group-hover:opacity-100">
        <p className="truncate text-xs text-white">{file.name}</p>
      </div>
    </div>
  );
}

export function JournalWorkspace({
  entries,
  selectedId,
}: {
  entries: Entry[];
  selectedId?: string;
}) {
  const selected =
    entries.find((entry) => entry.id === selectedId) ??
    entries[0] ??
    null;
  const [title, setTitle] = useState(selected?.title ?? "Daily trading review");
  const [content, setContent] = useState(selected?.content ?? "");
  const [mood, setMood] = useState(selected?.mood ?? "");
  const [tags, setTags] = useState(
    selected ? JSON.parse(selected.tags || "[]").join(", ") : "",
  );
  const [query, setQuery] = useState("");
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [imagePaths, setImagePaths] = useState(
    selected ? (JSON.parse(selected.imagePaths || "[]") as string[]) : [],
  );
  const [removedImagePaths, setRemovedImagePaths] = useState<string[]>([]);
  const [dragging, setDragging] = useState(false);
  const [isPending, startTransition] = useTransition();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return entries;
    return entries.filter((entry) => {
      const parsedTags = JSON.parse(entry.tags || "[]").join(" ");
      return `${entry.title} ${entry.content} ${entry.mood ?? ""} ${parsedTags}`
        .toLowerCase()
        .includes(needle);
    });
  }, [entries, query]);

  const entryId = selected?.id ?? "";
  const today = selected
    ? selected.date.toISOString().slice(0, 10)
    : new Date().toISOString().slice(0, 10);

  async function save(formData: FormData) {
    formData.set("tags", JSON.stringify(
      tags.split(",").map((tag: string) => tag.trim()).filter(Boolean),
    ));
    formData.set("removedImagePaths", JSON.stringify(removedImagePaths));
    pendingFiles.forEach((file) => formData.append("images", file));
    startTransition(async () => {
      await upsertJournalEntry(formData);
    });
  }

  function addFiles(files: FileList | File[]) {
    const valid = Array.from(files).filter(
      (file) =>
        ["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type) &&
        file.size <= 10 * 1024 * 1024,
    );
    setPendingFiles((current) => [...current, ...valid].slice(0, 8));
  }

  return (
    <div className="grid min-h-[calc(100vh-112px)] gap-5 xl:grid-cols-[300px_minmax(0,1fr)]">
      <aside className="glass-card journal-panel h-fit overflow-hidden p-3 xl:sticky xl:top-20">
        <div className="flex items-center justify-between px-2 pb-3 pt-1">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-accent">Notebook</p>
            <h1 className="mt-1 text-xl font-semibold">Trading Journal</h1>
          </div>
          <Link
            href="/journal"
            className="group grid size-10 place-items-center rounded-xl bg-primary text-primary-foreground shadow-lg shadow-accent/10 transition-all hover:-translate-y-0.5 hover:shadow-accent/20"
            aria-label="New journal entry"
          >
            <Plus className="size-4 transition-transform group-hover:rotate-90" />
          </Link>
        </div>
        <label className="relative mt-2 block">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search entries"
            className="h-11 w-full rounded-xl border border-input/80 bg-background/70 pl-9 pr-3 text-sm transition-colors focus:border-accent/50"
          />
        </label>
        <div className="mt-3 max-h-[calc(100vh-220px)] space-y-1.5 overflow-y-auto pr-1 journal-scroll">
          {filtered.map((entry) => (
            <Link
              key={entry.id}
              href={`/journal?id=${entry.id}`}
              className={`group block rounded-xl border p-3 transition-all duration-200 ${
                entry.id === selected?.id
                  ? "border-accent/30 bg-accent/10 shadow-[0_8px_24px_rgba(59,130,246,0.08)]"
                  : "border-transparent hover:border-white/[0.08] hover:bg-white/[0.04]"
              }`}
            >
              <p className="truncate text-sm font-medium">{entry.title}</p>
              <p className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                <CalendarDays className="size-3" />
                {entry.date.toLocaleDateString(undefined, {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {entry.mood && <Badge variant="secondary">{entry.mood}</Badge>}
                {(JSON.parse(entry.imagePaths || "[]") as string[]).length > 0 && (
                  <Badge variant="outline" className="gap-1">
                    <ImagePlus className="size-3" />
                    {(JSON.parse(entry.imagePaths || "[]") as string[]).length}
                  </Badge>
                )}
              </div>
            </Link>
          ))}
          {filtered.length === 0 && (
            <p className="p-3 text-sm text-muted-foreground">No entries found</p>
          )}
        </div>
      </aside>

      <section className="glass-card journal-editor overflow-hidden">
        <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-accent">
              {selected ? "Review session" : "New reflection"}
            </p>
            <h2 className="mt-1 text-lg font-semibold">
              {selected ? "Edit trading journal" : "Today's trade review"}
            </h2>
          </div>
          {selected && (
            <form action={deleteJournalEntry}>
              <input type="hidden" name="id" value={selected.id} />
              <button
                type="submit"
                className="grid size-10 place-items-center rounded-xl border border-border text-muted-foreground transition-colors hover:border-red-500/30 hover:bg-red-500/10 hover:text-red-400"
                aria-label="Delete entry"
              >
                <Trash2 className="size-4" />
              </button>
            </form>
          )}
        </div>
        <form action={save} className="space-y-5 p-5">
          <input type="hidden" name="id" value={entryId} />
          <input type="hidden" name="removedImagePaths" value={JSON.stringify(removedImagePaths)} />
          <div className="grid gap-3 md:grid-cols-2">
            <label className="block text-sm">
              <span className="text-muted-foreground">Entry title</span>
              <input
                name="title"
                required
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-input/80 bg-background/70 px-3 transition-colors focus:border-accent/50"
              />
            </label>
            <label className="block text-sm">
              <span className="text-muted-foreground">Review date</span>
              <input
                name="date"
                type="date"
                value={today}
                readOnly={Boolean(selected)}
                className="mt-1.5 h-11 w-full rounded-xl border border-input/80 bg-background/70 px-3"
              />
            </label>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <label className="block text-sm">
              <span className="text-muted-foreground">Trading mindset</span>
              <select
                name="mood"
                value={mood}
                onChange={(event) => setMood(event.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-input/80 bg-background/70 px-3"
              >
                <option value="">No mood</option>
                <option>Calm</option>
                <option>Focused</option>
                <option>Confident</option>
                <option>Hesitant</option>
                <option>Frustrated</option>
              </select>
            </label>
            <label className="block text-sm">
              <span className="text-muted-foreground">Tags</span>
              <input
                value={tags}
                onChange={(event) => setTags(event.target.value)}
                placeholder="breakout, A+, patience"
                className="mt-1.5 h-11 w-full rounded-xl border border-input/80 bg-background/70 px-3"
              />
            </label>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Trade screenshots</span>
              <span className="text-xs text-muted-foreground">JPEG, PNG, WebP or GIF · 10 MB max</span>
            </div>
            <div
              onDragEnter={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragOver={(event) => event.preventDefault()}
              onDragLeave={(event) => {
                event.preventDefault();
                if (!event.currentTarget.contains(event.relatedTarget as Node)) {
                  setDragging(false);
                }
              }}
              onDrop={(event) => {
                event.preventDefault();
                setDragging(false);
                addFiles(event.dataTransfer.files);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`cursor-pointer rounded-2xl border border-dashed p-5 text-center transition-all ${
                dragging
                  ? "scale-[1.01] border-accent bg-accent/10"
                  : "border-border bg-background/30 hover:border-accent/40 hover:bg-accent/[0.04]"
              }`}
            >
              <input
                ref={fileInputRef}
                name="images"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                multiple
                className="hidden"
                onChange={(event) => {
                  if (event.target.files) addFiles(event.target.files);
                }}
              />
              <UploadCloud className="mx-auto size-7 text-accent" />
              <p className="mt-2 text-sm font-medium">Drop screenshots here or browse</p>
              <p className="mt-1 text-xs text-muted-foreground">Add chart setups, entries, exits and reviews</p>
            </div>
          </div>

          {(imagePaths.length > 0 || pendingFiles.length > 0) && (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
              {imagePaths.map((imagePath) => (
                <div key={imagePath} className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-border bg-muted">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={imagePath} alt="Trade screenshot" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                  <button
                    type="button"
                    onClick={() => {
                      setImagePaths((current) => current.filter((path) => path !== imagePath));
                      setRemovedImagePaths((current) => [...current, imagePath]);
                    }}
                    className="absolute right-2 top-2 grid size-8 place-items-center rounded-lg bg-black/70 text-white opacity-0 backdrop-blur transition-opacity group-hover:opacity-100"
                    aria-label="Remove image"
                  >
                    <X className="size-4" />
                  </button>
                </div>
              ))}
              {pendingFiles.map((file, index) => (
                <div key={`${file.name}-${file.size}-${index}`} className="relative">
                  <FilePreview file={file} />
                  <button
                    type="button"
                    onClick={() => setPendingFiles((current) => current.filter((_, fileIndex) => fileIndex !== index))}
                    className="absolute right-2 top-2 grid size-8 place-items-center rounded-lg bg-black/70 text-white"
                    aria-label="Remove pending image"
                  >
                    <X className="size-4" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="overflow-hidden rounded-2xl border border-input/80 bg-background/40">
            <div className="flex items-center gap-2 border-b border-white/[0.07] px-4 py-2 text-xs text-muted-foreground">
              <Sparkles className="size-3.5 text-accent" />
              Reflection notes
            </div>
            <JournalEditor content={content} onChange={setContent} />
          </div>
          <textarea name="content" value={content} readOnly className="hidden" />
          <div className="flex items-center justify-between border-t border-white/[0.07] pt-4">
            <p className="hidden text-xs text-muted-foreground sm:block">
              Autosaved when you publish
            </p>
            <button
              type="submit"
              disabled={isPending}
              className="h-11 rounded-xl bg-primary px-6 text-sm font-medium text-primary-foreground shadow-lg shadow-accent/10 transition-all hover:-translate-y-0.5 disabled:pointer-events-none disabled:opacity-60"
            >
              {isPending ? "Saving..." : selected ? "Save changes" : "Publish entry"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
