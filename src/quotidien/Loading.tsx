import { Skeleton } from "@/components/ui/skeleton";
import { useLocation } from "react-router-dom";

export function SessionLoading() {
  return (
    <div role="status" className="grid min-h-dvh place-items-center p-4">
      <span className="sr-only">Chargement de la session…</span>
      <div
        aria-hidden="true"
        className="grid w-full max-w-md gap-5 rounded-lg border bg-card p-6 sm:p-9"
      >
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-9 w-2/3" />
        <Skeleton className="h-11" />
        <Skeleton className="h-11" />
        <Skeleton className="h-11" />
      </div>
    </div>
  );
}

function GuardLoading() {
  return (
    <div className="panel mx-auto grid w-full max-w-[560px] gap-3">
      <Skeleton className="h-6 w-44" />
      <Skeleton className="h-4 w-28" />
      <Skeleton className="h-11" />
      <Skeleton className="h-4 w-36" />
      <div className="pair">
        {[0, 1].map((i) => (
          <div key={i} className="grid gap-2">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-11" />
          </div>
        ))}
      </div>
      <Skeleton className="my-3 h-5 w-3/4" />
      <Skeleton className="h-11" />
      <Skeleton className="h-11" />
      <Skeleton className="my-2 h-14" />
      <Skeleton className="h-11" />
    </div>
  );
}

function HistoryLoading({ admin }: { admin: boolean }) {
  return (
    <div className="panel">
      <div className="period">
        <Skeleton className="size-11" />
        <Skeleton className="m-auto h-5 w-2/3" />
        <Skeleton className="size-11" />
      </div>
      {admin && (
        <>
          <Skeleton className="mb-4 h-11 w-full md:w-48" />
          <Skeleton className="mb-4 h-32 md:h-28" />
        </>
      )}
      <Skeleton className="mb-3 h-6 w-2/5" />
      {[0, 1, 2].map((i) => (
        <div key={i} className="grid gap-2 border-t py-4">
          <div className="flex justify-between">
            <Skeleton className="h-5 w-1/2" />
            <Skeleton className="h-5 w-1/5" />
          </div>
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="mt-4 h-2" />
        </div>
      ))}
    </div>
  );
}

function ManagementLoading({ path }: { path: string }) {
  const stats = path === "/admin/statistiques";
  return (
    <>
      <div className={stats ? "counts" : "filters"}>
        {Array.from({ length: path === "/admin/tarifs" ? 3 : 4 }, (_, i) => (
          <Skeleton key={i} className={stats ? "h-24" : "h-11"} />
        ))}
      </div>
      <div className="panel divide-y">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex flex-wrap items-center gap-3 py-5">
            <Skeleton className="h-5 w-4/5 md:w-2/5" />
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-6 w-20 rounded-full md:ml-auto" />
          </div>
        ))}
      </div>
    </>
  );
}

export function BoardLoading({ admin }: { admin: boolean }) {
  const { pathname } = useLocation();
  const management = admin && pathname.startsWith("/admin/");
  return (
    <div role="status">
      <span className="sr-only">Chargement des données…</span>
      <div aria-hidden="true">
        {pathname === "/" || management ? (
          <>
            <Skeleton className="mb-4 h-9 w-52" />
            {management ? (
              <ManagementLoading path={pathname} />
            ) : admin ? (
              <HistoryLoading admin />
            ) : (
              <div className="columns">
                <GuardLoading />
                <HistoryLoading admin={false} />
              </div>
            )}
          </>
        ) : (
          <GuardLoading />
        )}
      </div>
    </div>
  );
}
