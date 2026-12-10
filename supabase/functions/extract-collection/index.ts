import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigins = new Set([
  "https://sivapriya65.github.io",
  "http://localhost:5500",
  "http://127.0.0.1:5500",
]);
const maximumHtmlBytes = 2 * 1024 * 1024;
const maximumRedirects = 4;

function corsHeaders(origin: string | null) {
  const headers: Record<string, string> = {
    "Access-Control-Allow-Headers":
      "authorization, apikey, content-type, x-client-info",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
  if (origin && allowedOrigins.has(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
  }
  return headers;
}

function jsonResponse(
  body: Record<string, unknown>,
  status: number,
  headers: HeadersInit,
) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...Object.fromEntries(new Headers(headers)),
      "Content-Type": "application/json",
    },
  });
}

function isPublicIpv4(address: string) {
  const parts = address.split(".").map(Number);
  if (
    parts.length !== 4 ||
    parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)
  ) {
    return false;
  }
  const [first, second, third] = parts;
  return !(
    first === 0 ||
    first === 10 ||
    first === 127 ||
    (first === 100 && second >= 64 && second <= 127) ||
    (first === 169 && second === 254) ||
    (first === 172 && second >= 16 && second <= 31) ||
    (first === 192 && (second === 0 || second === 168) &&
      (second !== 0 || third === 0)) ||
    (first === 192 && second === 0 && third === 2) ||
    (first === 192 && second === 88 && third === 99) ||
    (first === 198 && (second === 18 || second === 19)) ||
    (first === 198 && second === 51 && third === 100) ||
    (first === 203 && second === 0 && third === 113) ||
    first >= 224
  );
}

function ipv6ToBigInt(address: string) {
  const normalized = address.toLowerCase().split("%")[0];
  if (normalized.includes(".")) {
    const lastColon = normalized.lastIndexOf(":");
    const ipv4Parts = normalized.slice(lastColon + 1).split(".").map(Number);
    if (
      ipv4Parts.length !== 4 ||
      ipv4Parts.some((part) =>
        !Number.isInteger(part) || part < 0 || part > 255
      )
    ) {
      return null;
    }
    const first = ((ipv4Parts[0] << 8) | ipv4Parts[1]).toString(16);
    const second = ((ipv4Parts[2] << 8) | ipv4Parts[3]).toString(16);
    address = `${normalized.slice(0, lastColon)}:${first}:${second}`;
  } else {
    address = normalized;
  }

  const halves = address.split("::");
  if (halves.length > 2) {
    return null;
  }
  const left = halves[0] ? halves[0].split(":") : [];
  const right = halves.length === 2 && halves[1] ? halves[1].split(":") : [];
  const missing = 8 - left.length - right.length;
  if (
    (halves.length === 1 && missing !== 0) ||
    (halves.length === 2 && missing < 1)
  ) {
    return null;
  }
  const groups = [...left, ...Array(Math.max(0, missing)).fill("0"), ...right];
  if (
    groups.length !== 8 ||
    groups.some((group) => !/^[0-9a-f]{1,4}$/.test(group))
  ) {
    return null;
  }
  return groups.reduce(
    (value, group) => (value << 16n) | BigInt(`0x${group}`),
    0n,
  );
}

function isPublicIpv6(address: string) {
  const value = ipv6ToBigInt(address);
  if (value === null) {
    return false;
  }
  const prefix = (bits: number) => value >> BigInt(128 - bits);
  if (
    value === 0n || value === 1n || prefix(10) === 0x3fan || prefix(8) === 0xffn
  ) {
    return false;
  }
  const first7 = prefix(7);
  if (first7 === 0x7en) {
    return false;
  }
  if (
    prefix(32) === 0x20010db8n ||
    prefix(32) === 0x20010000n ||
    prefix(16) === 0x2002n ||
    prefix(96) === 0x64ff9b000000n
  ) {
    return false;
  }
  if (prefix(96) === 0xffffn) {
    const ipv4 = [
      Number((value >> 24n) & 255n),
      Number((value >> 16n) & 255n),
      Number((value >> 8n) & 255n),
      Number(value & 255n),
    ].join(".");
    return isPublicIpv4(ipv4);
  }
  return prefix(3) === 1n;
}

function isIpAddress(hostname: string) {
  return hostname.startsWith("[") || /^\d+(?:\.\d+){3}$/.test(hostname);
}

async function validatePublicUrl(value: string) {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error("Enter a valid public website URL.");
  }
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    !url.hostname ||
    (url.port && url.port !== (url.protocol === "https:" ? "443" : "80"))
  ) {
    throw new Error(
      "Only public HTTP or HTTPS website URLs on standard ports are supported.",
    );
  }

  const hostname = url.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".local") ||
    hostname.endsWith(".internal") ||
    hostname.endsWith(".test") ||
    hostname.endsWith(".invalid") ||
    hostname.endsWith(".example")
  ) {
    throw new Error("Private or local website addresses cannot be accessed.");
  }

  if (isIpAddress(hostname)) {
    const publicAddress = hostname.includes(":")
      ? isPublicIpv6(hostname)
      : isPublicIpv4(hostname);
    if (!publicAddress) {
      throw new Error("Private or local website addresses cannot be accessed.");
    }
  } else {
    let records: string[];
    try {
      const [ipv4, ipv6] = await Promise.all([
        Deno.resolveDns(hostname, "A").catch(() => []),
        Deno.resolveDns(hostname, "AAAA").catch(() => []),
      ]);
      records = [...ipv4, ...ipv6];
    } catch {
      throw new Error("The website host could not be resolved.");
    }
    if (!records.length) {
      throw new Error("The website host could not be resolved.");
    }
    if (
      records.some((record) =>
        record.includes(":") ? !isPublicIpv6(record) : !isPublicIpv4(record)
      )
    ) {
      throw new Error("Private or local website addresses cannot be accessed.");
    }
  }
  url.hash = "";
  return url;
}

async function fetchPage(startUrl: URL) {
  let url = startUrl;
  for (let redirects = 0; redirects <= maximumRedirects; redirects += 1) {
    const response = await fetch(url, {
      redirect: "manual",
      signal: AbortSignal.timeout(12000),
      headers: {
        Accept: "text/html,application/xhtml+xml",
        "User-Agent":
          "ApartmentFinderCollectionExtractor/1.0 (+public listing metadata)",
      },
    });

    if ([301, 302, 303, 307, 308].includes(response.status)) {
      const location = response.headers.get("location");
      if (!location || redirects === maximumRedirects) {
        throw new Error(
          "The website redirected too many times or returned an invalid redirect.",
        );
      }
      url = await validatePublicUrl(new URL(location, url).href);
      continue;
    }
    if (response.status === 401 || response.status === 403) {
      throw new Error(
        "This website blocks automated access or requires you to sign in.",
      );
    }
    if (response.status === 429) {
      throw new Error(
        "This website is temporarily blocking automated requests. Try again later.",
      );
    }
    if (!response.ok) {
      throw new Error(
        `The website could not be accessed (HTTP ${response.status}).`,
      );
    }
    const contentType = (response.headers.get("content-type") || "")
      .toLowerCase();
    if (
      !contentType.includes("text/html") &&
      !contentType.includes("application/xhtml+xml")
    ) {
      throw new Error("The provided URL did not return an HTML listing page.");
    }
    const contentLength = Number(response.headers.get("content-length"));
    if (Number.isFinite(contentLength) && contentLength > maximumHtmlBytes) {
      throw new Error("The listing page is too large to analyze.");
    }
    if (!response.body) {
      throw new Error("The website returned an empty page.");
    }

    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) {
          break;
        }
        size += value.byteLength;
        if (size > maximumHtmlBytes) {
          await reader.cancel();
          throw new Error("The listing page is too large to analyze.");
        }
        chunks.push(value);
      }
    } finally {
      reader.releaseLock();
    }
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    const html = new TextDecoder().decode(bytes);
    if (/cf-chl-|challenge-platform|captcha-challenge/i.test(html)) {
      throw new Error(
        "This website is blocking automated access. Open the listing in a browser and enter the details manually.",
      );
    }
    if (
      /<input\b[^>]*\btype\s*=\s*["']?password/i.test(html) &&
      /\b(?:sign in|log in|login)\b/i.test(
        html.match(/<title\b[^>]*>([\s\S]*?)<\/title\s*>/i)?.[1] || "",
      )
    ) {
      throw new Error(
        "This listing requires you to sign in. Open it in a browser and enter the details manually.",
      );
    }
    return { html, url };
  }
  throw new Error("The website redirected too many times.");
}

function decodeHtml(value: string) {
  const decodeCodePoint = (value: string, radix: number) => {
    const codePoint = Number.parseInt(value, radix);
    return Number.isInteger(codePoint) && codePoint >= 0 &&
        codePoint <= 0x10ffff
      ? String.fromCodePoint(codePoint)
      : "";
  };
  return value
    .replace(/&#x([0-9a-f]+);?/gi, (_, code) => decodeCodePoint(code, 16))
    .replace(/&#(\d+);?/g, (_, code) => decodeCodePoint(code, 10))
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">");
}

function cleanText(value: unknown) {
  if (typeof value !== "string" && typeof value !== "number") {
    return "";
  }
  return decodeHtml(String(value).replace(/<[^>]*>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

function getMetaTags(html: string) {
  const meta: Record<string, string> = {};
  for (const match of html.matchAll(/<meta\b[^>]*>/gi)) {
    const attributes: Record<string, string> = {};
    for (
      const attribute of match[0].matchAll(
        /([^\s=/>]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g,
      )
    ) {
      attributes[attribute[1].toLowerCase()] = decodeHtml(
        attribute[2] ?? attribute[3] ?? attribute[4] ?? "",
      );
    }
    const key = (attributes.property || attributes.name || "").toLowerCase();
    const content = cleanText(attributes.content || "");
    if (key && content && !meta[key]) {
      meta[key] = content;
    }
  }
  return meta;
}

function asObject(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function asList(value: unknown) {
  return Array.isArray(value)
    ? value
    : value === undefined || value === null
    ? []
    : [value];
}

function addressText(value: unknown) {
  if (typeof value === "string") {
    return cleanText(value);
  }
  const address = asObject(value);
  if (!address) {
    return "";
  }
  return [
    address.streetAddress,
    address.addressLocality,
    address.addressRegion,
    address.postalCode,
    typeof address.addressCountry === "object"
      ? asObject(address.addressCountry)?.name
      : address.addressCountry,
  ].map(cleanText).filter(Boolean).join(", ");
}

function readCoordinates(value: unknown) {
  const geo = asObject(value);
  if (!geo) {
    return { latitude: "", longitude: "" };
  }
  const latitude = Number(geo.latitude);
  const longitude = Number(geo.longitude);
  if (
    geo.latitude === undefined ||
    geo.longitude === undefined ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    return { latitude: "", longitude: "" };
  }
  return { latitude: String(latitude), longitude: String(longitude) };
}

function findPropertyNodes(values: unknown[]) {
  const nodes: Record<string, unknown>[] = [];
  const stack = [...values];
  let visited = 0;
  while (stack.length && visited < 5000) {
    const value = stack.pop();
    const object = asObject(value);
    if (!object) {
      continue;
    }
    visited += 1;
    const types = asList(object["@type"]).map((type) =>
      String(type).split(/[\/#]/).pop()?.toLowerCase()
    );
    if (
      types.some((type) =>
        [
          "apartment",
          "house",
          "residence",
          "singlefamilyresidence",
          "accommodation",
          "product",
          "realestatelisting",
        ].includes(type || "")
      )
    ) {
      nodes.push(object);
    }
    for (const [key, nested] of Object.entries(object)) {
      if (
        key !== "author" && key !== "publisher" && key !== "review" &&
        key !== "aggregateRating"
      ) {
        stack.push(...asList(nested));
      }
    }
  }
  return nodes;
}

function getOwnerName(value: unknown) {
  return asList(value)
    .map((owner) =>
      typeof owner === "string"
        ? cleanText(owner)
        : cleanText(asObject(owner)?.name)
    )
    .find(Boolean) || "";
}

function getOwnerPhone(value: unknown) {
  return asList(value)
    .map((owner) => {
      const object = asObject(owner);
      const contactPoint = asObject(object?.contactPoint);
      return cleanText(
        object?.telephone || object?.phone || contactPoint?.telephone,
      );
    })
    .find(Boolean) || "";
}

function extractListing(html: string, pageUrl: URL) {
  const meta = getMetaTags(html);
  const titleMatch = html.match(/<title\b[^>]*>([\s\S]*?)<\/title\s*>/i);
  const pageTitle = cleanText(
    titleMatch?.[1] || meta["og:title"] || meta["twitter:title"] || "",
  );
  const jsonLdValues: unknown[] = [];
  for (
    const match of html.matchAll(
      /<script\b(?=[^>]*\btype\s*=\s*(?:"application\/ld\+json"|'application\/ld\+json'|application\/ld\+json))[^>]*>([\s\S]*?)<\/script\s*>/gi,
    )
  ) {
    try {
      jsonLdValues.push(JSON.parse(decodeHtml(match[1])));
    } catch {
      continue;
    }
  }

  const propertyNodes = findPropertyNodes(jsonLdValues);
  const pageNodes = jsonLdValues.flatMap((value) => asList(value)).map(asObject)
    .filter(Boolean) as Record<string, unknown>[];
  const mainEntityIds = new Set(
    pageNodes
      .filter((node) =>
        asList(node["@type"]).some((type) =>
          String(type).toLowerCase().endsWith("webpage")
        )
      )
      .flatMap((node) => asList(node.mainEntity))
      .map((entity) => cleanText(asObject(entity)?.["@id"]))
      .filter(Boolean),
  );

  const candidates = propertyNodes.map((node) => {
    const address = addressText(node.address);
    const name = cleanText(node.name);
    const coordinates = readCoordinates(node.geo);
    const description = cleanText(node.description);
    const owner = node.owner;
    const score = (name ? 2 : 0) + (address ? 3 : 0) +
      (coordinates.latitude ? 1 : 0) + (description ? 1 : 0) +
      (mainEntityIds.has(cleanText(node["@id"])) ? 5 : 0);
    return {
      score,
      listing: {
        collectionName: name || pageTitle,
        collectionUrl: pageUrl.href,
        name: name || pageTitle,
        address,
        ownerName: getOwnerName(owner),
        ownerPhone: getOwnerPhone(owner),
        latitude: coordinates.latitude,
        longitude: coordinates.longitude,
        description,
      },
    };
  }).sort((left, right) => right.score - left.score);

  let listing = candidates[0]?.listing;
  if (candidates.length > 1 && candidates[0].score === candidates[1].score) {
    throw new Error(
      "The page contains multiple apartment listings, so the correct one could not be identified.",
    );
  }
  if (!listing) {
    const address = [
      meta["street-address"],
      meta["og:street-address"],
      meta["address-locality"],
      meta["og:locality"],
      meta["address-region"],
      meta["og:region"],
      meta["postal-code"],
      meta["og:postal-code"],
    ].filter(Boolean).join(", ");
    const geoParts = (meta["geo.position"] || "").split(/[;,]/).map((part) =>
      part.trim()
    );
    const latitudeValue = meta["og:latitude"] ||
      meta["place:location:latitude"] || geoParts[0];
    const longitudeValue = meta["og:longitude"] ||
      meta["place:location:longitude"] || geoParts[1];
    const latitude = Number(latitudeValue);
    const longitude = Number(longitudeValue);
    const hasValidCoordinates = latitudeValue !== undefined &&
      longitudeValue !== undefined &&
      Number.isFinite(latitude) && latitude >= -90 && latitude <= 90 &&
      Number.isFinite(longitude) && longitude >= -180 && longitude <= 180;
    listing = {
      collectionName: pageTitle,
      collectionUrl: pageUrl.href,
      name: pageTitle,
      address,
      ownerName: "",
      ownerPhone: "",
      latitude: hasValidCoordinates ? String(latitude) : "",
      longitude: hasValidCoordinates ? String(longitude) : "",
      description: meta["og:description"] || meta.description || "",
    };
  } else if (!listing.description) {
    listing.description = meta["og:description"] || meta.description || "";
  }

  if (
    !listing.name || (!listing.address && candidates.length === 0 && !pageTitle)
  ) {
    throw new Error(
      "No identifiable apartment details were found on this page.",
    );
  }
  return listing;
}

Deno.serve(async (request) => {
  const headers = corsHeaders(request.headers.get("origin"));
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers });
  }
  if (request.method !== "POST") {
    return jsonResponse(
      { error: "Use POST to extract a listing." },
      405,
      headers,
    );
  }
  if (
    !request.headers.get("origin") ||
    !allowedOrigins.has(request.headers.get("origin") || "")
  ) {
    return jsonResponse(
      { error: "Requests from this website origin are not allowed." },
      403,
      headers,
    );
  }

  const authorization = request.headers.get("authorization");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");
  if (!authorization || !supabaseUrl || !supabaseAnonKey) {
    return jsonResponse(
      {
        error:
          "Sign in with an approved editor account before extracting listings.",
      },
      401,
      headers,
    );
  }

  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const token = authorization.replace(/^Bearer\s+/i, "");
  const { data: userData, error: userError } = await supabase.auth.getUser(
    token,
  );
  if (userError || !userData.user) {
    return jsonResponse(
      {
        error:
          "Sign in with an approved editor account before extracting listings.",
      },
      401,
      headers,
    );
  }
  const { data: editor, error: editorError } = await supabase
    .from("collection_editors")
    .select("user_id")
    .eq("user_id", userData.user.id)
    .maybeSingle();
  if (editorError) {
    return jsonResponse(
      { error: "Could not verify editor permissions. Try again later." },
      503,
      headers,
    );
  }
  if (!editor) {
    return jsonResponse(
      { error: "Only approved collection editors can extract listings." },
      403,
      headers,
    );
  }

  try {
    let body: Record<string, unknown>;
    try {
      body = await request.json();
    } catch {
      return jsonResponse(
        { error: "Provide the website URL as a JSON request body." },
        400,
        headers,
      );
    }
    if (!body || typeof body.url !== "string" || body.url.length > 2048) {
      return jsonResponse(
        { error: "Provide a website URL up to 2048 characters long." },
        400,
        headers,
      );
    }
    const startUrl = await validatePublicUrl(body.url);
    const { html, url } = await fetchPage(startUrl);
    const collection = extractListing(html, url);
    return jsonResponse({ collection }, 200, headers);
  } catch (error) {
    const message = error instanceof Error
      ? error.message
      : "The listing could not be extracted.";
    const status =
      /valid public website URL|standard ports|Private or local|host could not be resolved|Provide a website URL/i
          .test(message)
        ? 400
        : /multiple apartment listings|No identifiable apartment details/i.test(
            message,
          )
        ? 422
        : 502;
    return jsonResponse({ error: message }, status, headers);
  }
});
