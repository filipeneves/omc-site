import { useEffect, useState } from "react";
import { List } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Item = { id: string; n: string | null; title: string };

function Links({ items, current, onPick }: { items: Item[]; current: string; onPick?: () => void }) {
  return (
    <ol className="flex flex-col">
      {items.map((i) => {
        const on = i.id === current;
        return (
          <li key={i.id}>
            <a
              href={`#${i.id}`}
              onClick={onPick}
              aria-current={on ? "location" : undefined}
              className={cn(
                "flex min-h-10 items-baseline gap-3 border-[1.5px] px-3 py-1.5 text-[14.5px] leading-snug no-underline transition-colors duration-150",
                on ? "cut tone-10 bg-[#1c2033] border-indigo-ink text-white" : "border-transparent text-foreground hover:border-rule hover:tone-10",
              )}
            >
              <span className="w-7 shrink-0 text-right font-mono text-[12.5px] text-indigo-hi tabular-nums">{i.n ? `§${i.n}` : ""}</span>
              <span>{i.title}</span>
            </a>
          </li>
        );
      })}
    </ol>
  );
}

/** The spec's margin column: numbered sections, the one being read marked with a cut corner. */
export default function SpecContents({ items }: { items: Item[] }) {
  const [current, setCurrent] = useState(items[0]?.id ?? "");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const secs = items.map((i) => document.getElementById(i.id)).filter(Boolean) as HTMLElement[];
    let raf = 0;
    // The current section is the last one whose top has passed the reading line under the header.
    const update = () => {
      raf = 0;
      let id = secs[0]?.id ?? "";
      for (const s of secs) if (s.getBoundingClientRect().top <= 140) id = s.id;
      setCurrent(id);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("hashchange", onScroll);
    return () => {
      removeEventListener("scroll", onScroll);
      removeEventListener("hashchange", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [items]);

  const here = items.find((i) => i.id === current);

  return (
    <>
      <nav aria-label="Specification contents" className="panel sticky top-[66px] z-10 hidden max-h-[calc(100vh-80px)] self-start overflow-y-auto p-2 [scrollbar-width:thin] lg:block">
        <p className="px-3 pt-2 pb-2 font-display text-[15px] text-white">Contents</p>
        <Links items={items} current={current} />
      </nav>

      <div className="sticky top-[60px] z-20 lg:hidden">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="outline" className="w-full justify-start bg-[#0f1115]/95 backdrop-blur-[6px]">
              <List />
              <span className="truncate">
                {here?.n ? `§${here.n} ` : ""}
                {here?.title ?? "Contents"}
              </span>
              <span className="ml-auto text-xs font-normal text-mute">Contents</span>
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-[min(22rem,88vw)] gap-0 border-r-[1.5px] p-0">
            <SheetTitle className="border-b-[1.5px] border-rule px-5 py-4 font-display text-lg font-normal text-white">Contents</SheetTitle>
            <SheetDescription className="sr-only">Sections of the specification</SheetDescription>
            <nav aria-label="Specification contents" className="overflow-y-auto p-2">
              <Links items={items} current={current} onPick={() => setOpen(false)} />
            </nav>
          </SheetContent>
        </Sheet>
      </div>
    </>
  );
}
