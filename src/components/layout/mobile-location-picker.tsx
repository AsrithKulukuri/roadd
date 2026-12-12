"use client";

import { useState, useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Check, ChevronDown, MapPin } from "lucide-react";
import { SolidMapPin } from "@/components/ui/solid-icons";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useLocationsStore } from "@/stores/locations-store";
import { useSiteFeatures } from "@/components/providers/site-features-provider";
import { cn } from "@/lib/utils";

interface MobileLocationPickerProps {
  isTransparent?: boolean;
}

export function MobileLocationPicker({ isTransparent = false }: MobileLocationPickerProps) {
  const {
    cities,
    defaultLocation,
    fetchLocations,
    fetchDefaultLocation,
    userSelectedCity,
    userSelectedLocalities,
    setUserSelectedLocation,
  } = useLocationsStore();
  const { propertiesEnabled } = useSiteFeatures();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [open, setOpen] = useState(false);
  const [activeCityId, setActiveCityId] = useState<string>("");
  const [selectedLocalities, setSelectedLocalities] = useState<string[]>([]);

  useEffect(() => {
    fetchLocations?.();
    fetchDefaultLocation?.();
  }, [fetchLocations, fetchDefaultLocation]);

  const activeCityName = userSelectedCity || defaultLocation?.city || "Vijayawada";

  // Find target city object
  const targetCity = (activeCityId ? cities.find(c => c.id === activeCityId) : null)
    || cities.find(item => item.name.toLowerCase() === activeCityName.toLowerCase())
    || cities.find(item => item.name.toLowerCase() === (defaultLocation?.city || "vijayawada").toLowerCase())
    || cities[0];

  const cityName = targetCity?.name || activeCityName;
  // Available sublocations for target city (strictly exclude project names / builder branding)
  const isProjectOrBuilder = (name: string) => {
    if (!name) return false;
    const lower = name.toLowerCase().trim();
    return lower.includes(" by ") || /\b(by\s+[a-z]+|realty|builders|developers)\b/i.test(lower);
  };
  const sublocations = (targetCity?.sublocations || []).filter(
    (sub) => !isProjectOrBuilder(sub.name)
  );

  // When opening, initialize selected city & localities from URL or global store
  useEffect(() => {
    if (open) {
      const initialName = userSelectedCity || defaultLocation?.city || "Vijayawada";
      const initialCity =
        cities.find((item) => item.name.toLowerCase() === initialName.toLowerCase()) ||
        cities[0];
      if (initialCity) setActiveCityId(initialCity.id);
      const localityParam = params.get("locality") || params.get("localities") || "";
      if (localityParam) {
        setSelectedLocalities(localityParam.split(",").map(l => l.trim()).filter(Boolean));
      } else if (userSelectedLocalities && userSelectedLocalities.length > 0) {
        setSelectedLocalities(userSelectedLocalities);
      } else {
        setSelectedLocalities([]);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Show selected city name in the top navbar, or "Select City" when none is chosen
  const label = userSelectedCity || "Select City";

  const toggleSublocation = (name: string) => {
    setSelectedLocalities((prev) => {
      const exists = prev.some((l) => l.toLowerCase() === name.toLowerCase());
      if (exists) {
        return prev.filter((l) => l.toLowerCase() !== name.toLowerCase());
      } else {
        return [...prev, name];
      }
    });
  };

  const selectAll = () => {
    setSelectedLocalities([]);
  };

  const applySelection = () => {
    // 1. Flow active city into store
    setUserSelectedLocation(cityName, []);

    // 2. Direct to search / update URL
    const next = new URLSearchParams(pathname === "/search" ? params.toString() : "");
    for (const key of ["city", "cities", "locality", "localities", "sublocation", "location", "q", "search", "nearMe", "page", "focus", "openFilters"]) {
      next.delete(key);
    }
    if (!propertiesEnabled) next.set("type", "projects");
    next.set("city", cityName);
    if (selectedLocalities.length > 0) {
      next.set("locality", selectedLocalities.join(","));
    }
    setOpen(false);
    router.push(`/search?${next}`);
  };

  const row = "flex min-h-12 w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-border-default bg-bg-card px-3.5 py-3 text-left text-sm font-semibold transition-colors hover:border-amber-500 hover:bg-amber-500/5 focus-visible:outline-2 focus-visible:outline-amber-500";

  // Show all configured cities (matching desktop hero city tabs)
  const availableCities = cities;

  return (
    <div className="ml-auto shrink-0 sm:hidden">
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <button
            type="button"
            aria-label={`Choose location: ${label}`}
            className={cn(
              "h-8 px-3 rounded-full flex items-center gap-1.5 active:scale-95 cursor-pointer max-w-[160px] transition-all",
              isTransparent
                ? "bg-white/95 backdrop-blur-md border border-white/60 shadow-md text-slate-950 font-bold text-xs"
                : "bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 shadow-xs text-white font-semibold text-xs hover:border-amber-500/50"
            )}
          >
            <SolidMapPin className={cn("w-3.5 h-3.5 shrink-0", isTransparent ? "text-amber-500" : "text-amber-400")} />
            <span className="truncate">{label}</span>
            <ChevronDown className={cn("w-3 h-3 shrink-0", isTransparent ? "text-slate-500" : "text-slate-400 opacity-80")} />
          </button>
        </DialogTrigger>
        <DialogContent className="flex max-h-[85dvh] w-[calc(100%-2rem)] flex-col gap-3.5 rounded-2xl p-5">
          <div className="pr-7">
            <DialogTitle>Areas in {cityName}</DialogTitle>
            <DialogDescription className="mt-1">
              Select one or multiple sublocations to explore.
            </DialogDescription>
          </div>

          {/* Quick city switcher tabs if multiple cities exist */}
          {availableCities.length > 1 && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
              {availableCities.map((c) => {
                const isActive = (targetCity?.id === c.id) || (cityName.toLowerCase() === c.name.toLowerCase());
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setActiveCityId(c.id);
                      setSelectedLocalities([]);
                    }}
                    className={cn(
                      "px-3 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap shrink-0 border cursor-pointer",
                      isActive
                        ? "bg-amber-500 text-slate-950 border-amber-500 shadow-2xs"
                        : "bg-bg-primary text-text-secondary border-border-default hover:text-text-primary hover:border-slate-300"
                    )}
                  >
                    {c.name}
                  </button>
                );
              })}
            </div>
          )}

          <div className="min-h-0 space-y-2 overflow-y-auto overscroll-contain pr-0.5">
            {/* Option to select All of City */}
            <button
              type="button"
              className={cn(
                row,
                selectedLocalities.length === 0
                  ? "border-amber-400 bg-amber-500/10 text-amber-950 font-bold"
                  : "border-border-default hover:border-amber-500 hover:bg-amber-500/5"
              )}
              onClick={selectAll}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={cn(
                    "w-5 h-5 rounded-md flex items-center justify-center border transition-all shrink-0",
                    selectedLocalities.length === 0
                      ? "bg-amber-500 border-amber-500 text-slate-950 shadow-2xs"
                      : "border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
                  )}
                >
                  {selectedLocalities.length === 0 && <Check size={13} strokeWidth={3} />}
                </div>
                <span>All of {cityName}</span>
              </div>
            </button>

            {/* List of Sublocations with multi-select toggles */}
            {sublocations.map((item) => {
              const isSelected = selectedLocalities.some(
                (l) => l.toLowerCase() === item.name.toLowerCase()
              );
              return (
                <button
                  type="button"
                  key={item.id}
                  className={cn(
                    row,
                    isSelected
                      ? "border-amber-400 bg-amber-500/10 text-amber-950 font-bold"
                      : "border-border-default hover:border-amber-500 hover:bg-amber-500/5"
                  )}
                  onClick={() => toggleSublocation(item.name)}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={cn(
                        "w-5 h-5 rounded-md flex items-center justify-center border transition-all shrink-0",
                        isSelected
                          ? "bg-amber-500 border-amber-500 text-slate-950 shadow-2xs"
                          : "border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
                      )}
                    >
                      {isSelected && <Check size={13} strokeWidth={3} />}
                    </div>
                    <span className="truncate">{item.name}</span>
                  </div>
                </button>
              );
            })}

            {sublocations.length === 0 && (
              <p className="py-5 text-center text-sm text-text-secondary">
                No sublocations added yet for {cityName}.
              </p>
            )}
          </div>

          {/* Bottom Action Footer */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2 shrink-0">
            {selectedLocalities.length > 0 && (
              <button
                type="button"
                onClick={selectAll}
                className="h-11 px-3 text-xs font-bold text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer shrink-0"
              >
                Clear ({selectedLocalities.length})
              </button>
            )}
            <button
              type="button"
              onClick={applySelection}
              className="flex-1 min-h-11 bg-slate-950 hover:bg-slate-900 active:scale-[0.99] text-white font-extrabold text-xs sm:text-sm rounded-xl flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
            >
              <span>Apply</span>
              <span className="px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] sm:text-[11px] font-black shadow-2xs">
                {selectedLocalities.length > 0 ? `${selectedLocalities.length} Selected` : "All Areas"}
              </span>
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

