"use client";

import { useCallback, useMemo, useState } from "react";
import useSWR, { mutate } from "swr";
import { toast } from "sonner";
import { useLocale } from "next-intl";
import { ArrowRight, Loader2, Trash2 } from "lucide-react";
import {
  GearSearchCombobox,
  type GearOption,
} from "~/components/gear/gear-search-combobox";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "~/components/ui/alert-dialog";
import { Button } from "~/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "~/components/ui/dialog";
import { Input } from "~/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import { useDebounce } from "~/lib/hooks/useDebounce";
import { formatDate } from "~/lib/format/date";
import {
  actionDeleteRumoredGear,
  actionRedirectRumoredGear,
} from "~/server/admin/rumors/actions";
import type { RumoredGearRow } from "~/types/admin-rumors";

const PAGE_SIZES = [10, 20, 50, 100] as const;

type RumorList = { items: RumoredGearRow[]; totalCount: number };

async function fetchRumors(url: string): Promise<RumorList> {
  const response = await fetch(url);
  if (!response.ok)
    throw new Error((await response.text()) || "Request failed");
  return response.json() as Promise<RumorList>;
}

function RumorActions({ row }: { row: RumoredGearRow }) {
  const [redirectOpen, setRedirectOpen] = useState(false);
  const [target, setTarget] = useState<GearOption | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const removeFromList = () => {
    void mutate(
      (key) =>
        typeof key === "string" && key.startsWith("/api/admin/rumors/list?"),
      (current: RumorList | undefined) => {
        if (!current) return current;
        return {
          items: current.items.filter((item) => item.id !== row.id),
          totalCount: current.totalCount,
        };
      },
      { revalidate: true },
    );
  };

  async function redirectToTarget() {
    if (!target || isSaving) return;
    setIsSaving(true);
    try {
      await actionRedirectRumoredGear({
        rumorId: row.id,
        targetGearId: target.id,
      });
      toast.success("Rumor redirected", {
        description: `${row.name} → ${target.name}`,
      });
      setRedirectOpen(false);
      setTarget(null);
      removeFromList();
    } catch {
      toast.error("Failed to redirect rumor");
    } finally {
      setIsSaving(false);
    }
  }

  async function deleteRumor() {
    if (isDeleting) return;
    setIsDeleting(true);
    try {
      await actionDeleteRumoredGear(row.id);
      toast.success("Rumor deleted", { description: row.name });
      removeFromList();
    } catch {
      toast.error("Failed to delete rumor");
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="flex items-center gap-1">
      <Dialog
        open={redirectOpen}
        onOpenChange={(open) => {
          setRedirectOpen(open);
          if (!open) setTarget(null);
        }}
      >
        <DialogTrigger asChild>
          <Button variant="outline" size="sm">
            <ArrowRight className="mr-2 size-4" /> Redirect
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Redirect rumored item</DialogTitle>
            <DialogDescription>
              Choose the published gear item that replaced {row.name}. The old
              item will be hidden and its URL will permanently redirect.
            </DialogDescription>
          </DialogHeader>
          <GearSearchCombobox
            value={target}
            setValue={setTarget}
            onSelectionChange={setTarget}
            placeholder="Select successor gear"
            searchPlaceholder="Search published gear..."
            emptyText="No published gear found"
            excludeIds={[row.id]}
            disabled={isSaving}
            inDialog
          />
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setRedirectOpen(false)}
              disabled={isSaving}
            >
              Cancel
            </Button>
            <Button onClick={redirectToTarget} disabled={!target || isSaving}>
              {isSaving ? (
                <Loader2 className="mr-2 size-4 animate-spin" />
              ) : null}
              Redirect
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            aria-label={`Delete ${row.name}`}
            disabled={isDeleting}
          >
            <Trash2 className="text-destructive size-4" />
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete rumored item?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently deletes {row.name} and its associated data. This
              action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={deleteRumor}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export function RumorsTable() {
  const locale = useLocale();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState<number>(20);
  const query = useDebounce(search, 300);
  const key = useMemo(() => {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    });
    if (query.trim()) params.set("q", query.trim());
    return `/api/admin/rumors/list?${params.toString()}`;
  }, [limit, page, query]);
  const {
    data,
    error,
    isLoading,
    isValidating,
    mutate: revalidate,
  } = useSWR(key, fetchRumors, {
    keepPreviousData: true,
    revalidateOnFocus: false,
  });
  const items = error ? [] : (data?.items ?? []);
  const totalCount = error ? 0 : (data?.totalCount ?? 0);
  const pageCount = Math.ceil(totalCount / limit);
  const loading = isLoading || isValidating;
  const onPageSizeChange = useCallback((value: string) => {
    setLimit(Number(value));
    setPage(1);
  }, []);

  return (
    <div className="overflow-hidden rounded-md border">
      <div className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-md flex-1">
          <Input
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Filter by name, slug, or brand..."
            className="pr-10"
          />
          {loading ? (
            <Loader2 className="text-muted-foreground absolute top-1/2 right-3 size-4 -translate-y-1/2 animate-spin" />
          ) : null}
        </div>
        <div className="flex items-center gap-2 text-sm">
          <span className="text-muted-foreground">Rows per page:</span>
          <Select value={String(limit)} onValueChange={onPageSizeChange}>
            <SelectTrigger className="w-20">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PAGE_SIZES.map((size) => (
                <SelectItem key={size} value={String(size)}>
                  {size}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className={loading ? "opacity-60 transition-opacity" : ""}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Brand</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Created</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {error ? (
              <TableRow>
                <TableCell colSpan={5} className="h-24 text-center">
                  <div className="flex flex-col items-center gap-2">
                    <span>Could not load rumored items.</span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => void revalidate()}
                    >
                      Retry
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ) : items.length ? (
              items.map((row) => (
                <TableRow key={row.id}>
                  <TableCell>
                    <div className="font-medium">{row.name}</div>
                    <div className="text-muted-foreground font-mono text-xs">
                      {row.slug}
                    </div>
                  </TableCell>
                  <TableCell>{row.brandName}</TableCell>
                  <TableCell>{row.gearType}</TableCell>
                  <TableCell>
                    {formatDate(row.createdAt, { locale, preset: "date-long" })}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end">
                      <RumorActions row={row} />
                    </div>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={5} className="h-24 text-center">
                  {loading ? "Loading rumors..." : "No rumored items found."}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
        <div className="flex flex-col gap-3 border-t px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
          {error ? (
            <span className="text-muted-foreground">Rumors unavailable.</span>
          ) : (
            <span className="text-muted-foreground">
              Showing {items.length} of {totalCount} rumors
            </span>
          )}
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((value) => Math.max(1, value - 1))}
              disabled={page <= 1 || loading}
            >
              Previous
            </Button>
            <span className="text-muted-foreground min-w-20 text-center">
              Page {page} of {Math.max(pageCount, 1)}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((value) => value + 1)}
              disabled={page >= pageCount || loading}
            >
              Next
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
