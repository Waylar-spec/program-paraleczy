import { createServiceClient } from "@/lib/supabase/service"

/**
 * Formeds.pl to sklep na Shopify. Link „cała lista do koszyka”:
 *   https://formeds.pl/cart/<wariant>:1,<wariant>:1?storefront=true&discount=PARALECZY20&sca_ref=…
 * Shopify tworzy nowy koszyk ze wszystkimi produktami, nalicza kod rabatowy i otwiera stronę koszyka
 * (nie od razu kasę) z parametrem polecającym — sprawdzone na żywym sklepie 20.12.2026.
 * Id wariantów bierzemy z publicznego /products/<handle>.js (cache 24 h), bez kolumny w bazie.
 */
export const FORMEDS_REF = "11220768.wIBh3GWahK"
export const FORMEDS_CART_DISCOUNT = "PARALECZY20"

async function variantId(handle: string): Promise<number | null> {
  try {
    const r = await fetch(`https://formeds.pl/products/${encodeURIComponent(handle)}.js`, {
      next: { revalidate: 86_400 },
      signal: AbortSignal.timeout(4000),
    })
    if (!r.ok) return null
    const p = (await r.json()) as { variants?: { id: number; available: boolean }[] }
    const v = p.variants?.find((x) => x.available) ?? p.variants?.[0]
    return v?.id ?? null
  } catch {
    return null
  }
}

/** Link do koszyka Formeds ze wszystkimi produktami (po 1 szt.). null, gdy żadnego nie udało się znaleźć. */
export async function formedsCartUrl(handles: string[]): Promise<{ url: string; count: number } | null> {
  const unique = [...new Set(handles.filter(Boolean))]
  const ids = (await Promise.all(unique.map(variantId))).filter((x): x is number => x !== null)
  if (!ids.length) return null
  const items = ids.map((id) => `${id}:1`).join(",")
  const qs = new URLSearchParams({ storefront: "true", discount: FORMEDS_CART_DISCOUNT, sca_ref: FORMEDS_REF })
  return { url: `https://formeds.pl/cart/${items}?${qs}`, count: ids.length }
}

/**
 * Link do koszyka z suplementami pacjenta. Celowo NIE w pliku "use server" — przyjmuje id pacjenta,
 * więc woła go tylko serwer: strona portalu (po kodzie dostępu) i akcja klinicysty (po sprawdzeniu właściciela).
 */
export async function patientSupplementsCart(patientId: string) {
  const { data } = await createServiceClient()
    .from("patient_supplements")
    .select("supplements(formeds_handle)")
    .eq("patient_id", patientId)
  const handles = (data ?? []).map((r) => (r.supplements as unknown as { formeds_handle: string } | null)?.formeds_handle ?? "")
  return formedsCartUrl(handles)
}
