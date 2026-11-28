// Option id → text of a Magento select attribute, from Magento GraphQL attribute metadata
// (customAttributeMetadataV2), e.g. item_code 2727 → "PSR15512". Cached per store view + attribute.

const MAGENTO_BASE = (process.env.NEXT_PUBLIC_MAGENTO_BASE_URL || "").replace(/\/+$/, "");
const cache = new Map<string, { value: Map<string, string> | null; expires: number }>();

export async function getAttributeOptionLabels(store: string, attributeCode: string, authHeader: string): Promise<Map<string, string> | null> {
    const key = `${store}|${attributeCode}`;
    const hit = cache.get(key);
    if (hit && hit.expires > Date.now()) return hit.value;
    let value: Map<string, string> | null = null;
    try {
        const res = await fetch(`${MAGENTO_BASE}/graphql`, {
            method: "POST",
            headers: { "Content-Type": "application/json", Store: store, ...(authHeader && { Authorization: authHeader }) },
            body: JSON.stringify({
                query: `query($code: String!) { customAttributeMetadataV2(attributes: [{ attribute_code: $code, entity_type: "catalog_product" }]) { items { options { label value } } } }`,
                variables: { code: attributeCode },
            }),
            cache: "no-store",
        });
        const json = await res.json();
        const opts = json?.data?.customAttributeMetadataV2?.items?.[0]?.options;
        if (Array.isArray(opts)) value = new Map(opts.map((o: any) => [String(o.value), String(o.label)]));
        else console.warn(`[attribute-options] ${store}/${attributeCode}:`, json?.errors?.[0]?.message || "no options");
    } catch (err: any) {
        console.warn(`[attribute-options] ${store}/${attributeCode}:`, err?.message || err);
    }
    cache.set(key, { value, expires: Date.now() + (value ? 10 * 60 * 1000 : 60 * 1000) });
    return value;
}
