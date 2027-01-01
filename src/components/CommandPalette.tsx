"use client";

import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "cmdk";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { NotebookPen, Search, Upload } from "lucide-react";

import { Button } from "@/components/ui/button";

const routes = [
  { label: "Overview", href: "/" },
  { label: "Trades", href: "/trades" },
  { label: "Journal", href: "/journal" },
  { label: "Prop Firms", href: "/prop-firms" },
  { label: "Settings", href: "/settings" },
];

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const router = useRouter();

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((value) => !value);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const navigate = (href: string) => {
    setOpen(false);
    setQuery("");
    router.push(href);
  };

  return (
    <>
      <Button
        type="button"
        variant="outline"
        className="h-9 gap-2 text-muted-foreground"
        onClick={() => setOpen(true)}
      >
        <Search className="size-4" />
        <span className="hidden sm:inline">Search</span>
        <kbd className="ml-4 rounded border border-border px-1.5 text-xs">⌘K</kbd>
      </Button>

      {open && (
        <div
          className="fixed inset-0 z-50 bg-black/60 p-4 backdrop-blur-sm"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <CommandDialog open onOpenChange={setOpen} className="mx-auto mt-[12vh] max-w-lg">
            <CommandInput
              value={query}
              onValueChange={setQuery}
              placeholder="Search or navigate..."
              className="h-12 w-full border-b border-border px-4"
            />
            <CommandList className="max-h-80 overflow-y-auto p-2">
              <CommandEmpty>No results found.</CommandEmpty>
              <CommandGroup heading="Navigate">
                {routes.map((route) => (
                  <CommandItem
                    key={route.href}
                    value={route.label}
                    onSelect={() => navigate(route.href)}
                    className="flex cursor-pointer items-center rounded-lg px-3 py-2 text-sm aria-selected:bg-accent aria-selected:text-accent-foreground"
                  >
                    {route.label}
                  </CommandItem>
                ))}
              </CommandGroup>
              <CommandGroup heading="Actions">
                <CommandItem
                  value="New journal entry"
                  onSelect={() => navigate("/journal")}
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm aria-selected:bg-accent aria-selected:text-accent-foreground"
                >
                  <NotebookPen className="size-4" /> New journal entry
                </CommandItem>
                <CommandItem
                  value="Import CSV"
                  onSelect={() => navigate("/settings")}
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm aria-selected:bg-accent aria-selected:text-accent-foreground"
                >
                  <Upload className="size-4" /> Import CSV
                </CommandItem>
              </CommandGroup>
            </CommandList>
          </CommandDialog>
        </div>
      )}
    </>
  );
}
