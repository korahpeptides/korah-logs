// Rest alert (b110) and shot reminders (b114), personal tracker only. The page can't run while the phone is locked, so when a rest
// starts it asks this Worker to send a push notification at the moment the rest ends.
//   GET  /rest/key     the public key the phone needs to subscribe
//   POST /rest/set     { sub, at, title, body, seq }   replaces this phone's timer
//   POST /rest/cancel  { endpoint, seq }
//   POST /rest/shots   { sub, seq, list: [[time, [shot ids], 1 for a second reminder], ...] }   replaces this phone's
//                      shot reminders; an empty list ends them. Times and ids only: no names or doses are sent here.
// Everything else is the static app (dist/personal), which Cloudflare serves before this code is reached.
// The signing key is made on first use and never leaves the Durable Object, so there is no secret to set up.
const HOSTS = /(^|\.)(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/;
const MAX_WAIT = 3600e3; // no rest is longer than an hour
const MAX_PHONES = 50;
const MAX_SHOT_PHONES = 20; // devices with shot reminders; a new one is refused rather than pushing an old one out
const MAX_AHEAD = 20 * 864e5; // shot reminders reach 15 days ahead
const enc = new TextEncoder();

const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64 = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const join = (...parts) => {
  const out = new Uint8Array(parts.reduce((a, p) => a + p.length, 0));
  let at = 0;
  for (const p of parts) out.set(p, at), (at += p.length);
  return out;
};
const json = (o, status = 200) => Response.json(o, { status, headers: { "cache-control": "no-store" } });

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith("/rest/")) return new Response("Not found", { status: 404 });
    // only the app itself may set timers
    const from = req.headers.get("origin");
    if (req.method === "POST" && from !== url.origin) return json({ error: "origin" }, 403);
    return env.REST.get(env.REST.idFromName("all")).fetch(req);
  },
};

async function hkdf(salt, ikm, info, len) {
  const k = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, k, len * 8));
}
// RFC 8291: only the phone that subscribed can read the message
async function encrypt(sub, text) {
  const theirs = unb64(sub.keys.p256dh),
    pair = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]),
    ours = new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey)),
    pub = await crypto.subtle.importKey("raw", theirs, { name: "ECDH", namedCurve: "P-256" }, false, []),
    shared = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: pub }, pair.privateKey, 256)),
    salt = crypto.getRandomValues(new Uint8Array(16)),
    ikm = await hkdf(unb64(sub.keys.auth), shared, join(enc.encode("WebPush: info\0"), theirs, ours), 32),
    cek = await hkdf(salt, ikm, enc.encode("Content-Encoding: aes128gcm\0"), 16),
    nonce = await hkdf(salt, ikm, enc.encode("Content-Encoding: nonce\0"), 12),
    key = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]),
    body = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, key, join(enc.encode(text), new Uint8Array([2]))));
  return join(salt, new Uint8Array([0, 0, 16, 0, ours.length]), ours, body);
}
// RFC 8292: tells Apple's push service who is sending
async function vapid(keys, endpoint, site) {
  const part = (o) => b64(enc.encode(JSON.stringify(o))),
    head = part({ typ: "JWT", alg: "ES256" }) + "." + part({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 3600, sub: site }),
    key = await crypto.subtle.importKey("jwk", keys.priv, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]),
    sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, enc.encode(head));
  return `vapid t=${head}.${b64(sig)}, k=${keys.pub}`;
}

export class RestTimers {
  constructor(state) {
    this.state = state;
    this.db = state.storage;
  }
  // one at a time, so two first visits can't make two keys
  keys() {
    return this.state.blockConcurrencyWhile(async () => {
      let k = await this.db.get("keys");
      if (!k) {
        const p = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
        k = { pub: b64(await crypto.subtle.exportKey("raw", p.publicKey)), priv: await crypto.subtle.exportKey("jwk", p.privateKey) };
        await this.db.put("keys", k);
      }
      return k;
    });
  }
  async id(endpoint) {
    return "t:" + b64(await crypto.subtle.digest("SHA-256", enc.encode(endpoint)));
  }
  async plan() {
    const rests = [...(await this.db.list({ prefix: "t:" })).values()].map((r) => r.at || Infinity),
      shots = [...(await this.db.list({ prefix: "s:" })).values()].map((r) => r.list.reduce((a, x) => Math.min(a, x[0]), Infinity)),
      next = Math.min(...rests, ...shots);
    next < Infinity ? await this.db.setAlarm(next) : await this.db.deleteAlarm();
  }
  async fetch(req) {
    const url = new URL(req.url);
    if (req.method === "GET" && url.pathname === "/rest/key") return json({ key: (await this.keys()).pub });
    if (req.method !== "POST") return json({ error: "not found" }, 404);
    let q;
    try {
      const raw = await req.text();
      if (raw.length > (url.pathname === "/rest/shots" ? 60000 : 4000)) return json({ error: "too big" }, 413);
      q = JSON.parse(raw);
    } catch (e) {
      return json({ error: "bad request" }, 400);
    }
    const seq = Number(q.seq) || 0;
    if (url.pathname === "/rest/cancel") {
      const id = await this.id(String(q.endpoint)),
        old = await this.db.get(id);
      // seq: a slow older request must not undo a newer one
      if (old && seq >= old.seq) await this.db.put(id, { ...old, at: 0, seq });
      await this.plan();
      return json({ ok: true });
    }
    if (url.pathname !== "/rest/set" && url.pathname !== "/rest/shots") return json({ error: "not found" }, 404);
    const now = Date.now(),
      at = Number(q.at);
    try {
      const e = new URL(q.sub.endpoint);
      if (e.protocol !== "https:" || !HOSTS.test(e.hostname) || unb64(q.sub.keys.p256dh).length !== 65 || unb64(q.sub.keys.auth).length !== 16) throw 0;
    } catch (e) {
      return json({ error: "bad subscription" }, 400);
    }
    if (url.pathname === "/rest/shots") return this.setShots(q, seq, now, url.origin);
    if (!(at > now - 1000 && at < now + MAX_WAIT)) return json({ error: "bad time" }, 400);
    const id = await this.id(q.sub.endpoint),
      old = await this.db.get(id);
    if (old && old.gone) {
      await this.db.delete(id);
      return json({ gone: true }, 410);
    }
    if (!old || seq >= old.seq) {
      await this.db.put(id, {
        sub: { endpoint: q.sub.endpoint, keys: { p256dh: q.sub.keys.p256dh, auth: q.sub.keys.auth } },
        at, seq, site: url.origin, title: String(q.title || "").slice(0, 100), body: String(q.body || "").slice(0, 300),
      });
      const all = [...(await this.db.list({ prefix: "t:" }))].sort((a, b) => b[1].seq - a[1].seq);
      for (const [k] of all.slice(MAX_PHONES)) await this.db.delete(k);
    }
    await this.plan();
    return json({ ok: true });
  }
  async setShots(q, seq, now, site) {
    const ok = (x) => Array.isArray(x) && Number.isFinite(x[0]) && x[0] < now + MAX_AHEAD && Array.isArray(x[1]) && x[1].length <= 60 && x[1].every((k) => typeof k === "string" && /^[\w|-]{1,60}$/.test(k));
    if (!Array.isArray(q.list) || q.list.length > 400 || !q.list.every(ok)) return json({ error: "bad list" }, 400);
    const id = "s" + (await this.id(q.sub.endpoint)).slice(1),
      old = await this.db.get(id),
      list = q.list.filter((x) => x[0] > now - 1000).map((x) => (x[2] ? [x[0], x[1], 1] : [x[0], x[1]]));
    if (old && old.gone) {
      await this.db.delete(id);
      return json({ gone: true }, 410);
    }
    if (old && seq < old.seq) return json({ ok: true });
    if (!list.length) await this.db.delete(id);
    else {
      if (!old) {
        // phones whose reminders ran out long ago make room
        const all = [...(await this.db.list({ prefix: "s:" }))];
        for (const [k, r] of all) if (!r.list.length && r.seq < now - MAX_AHEAD) await this.db.delete(k);
        if ((await this.db.list({ prefix: "s:" })).size >= MAX_SHOT_PHONES) return json({ error: "full" }, 429);
      }
      await this.db.put(id, { sub: { endpoint: q.sub.endpoint, keys: { p256dh: q.sub.keys.p256dh, auth: q.sub.keys.auth } }, seq, site, list });
    }
    await this.plan();
    return json({ ok: true });
  }
  async alarm() {
    const due = [...(await this.db.list({ prefix: "t:" }))].filter(([, r]) => r.at && r.at <= Date.now() + 50);
    for (const [id, r] of due) await this.db.put(id, { ...r, at: 0 });
    const shots = [];
    for (const [id, r] of await this.db.list({ prefix: "s:" })) {
      const now = Date.now() + 50,
        out = r.list.filter((x) => x[0] <= now);
      if (!out.length) continue;
      await this.db.put(id, { ...r, list: r.list.filter((x) => x[0] > now) });
      // more than an hour late (the service was down): too old to be useful
      for (const x of out) if (x[0] > now - 3600e3) shots.push([id, r, x]);
    }
    await Promise.all([
      ...due.map(([id, r]) => this.send(id, r, { kind: "rest", title: r.title, body: r.body }, 60)),
      // a phone that is off or out of reach gets its reminder up to four hours later
      ...shots.map(([id, r, x]) => this.send(id, r, { kind: "shot", at: x[0], k: x[1], again: x[2] || 0 }, 14400)),
    ]);
    await this.plan();
  }
  async send(id, r, msg, ttl) {
    const keys = await this.keys();
    for (let go = 0; go < 2; go++) {
      try {
        const res = await fetch(r.sub.endpoint, {
          method: "POST",
          // TTL: if the phone has no signal for a minute, a late rest alert is worse than none
          headers: { authorization: await vapid(keys, r.sub.endpoint, r.site), "content-encoding": "aes128gcm", "content-type": "application/octet-stream", ttl: String(ttl), urgency: "high" },
          body: await encrypt(r.sub, JSON.stringify(msg)),
        });
        if (res.ok) return;
        console.log(msg.kind + " alert refused", res.status, (await res.text()).slice(0, 200));
        if (res.status === 404 || res.status === 410) {
          const now = await this.db.get(id);
          if (now && now.seq === r.seq) await this.db.put(id, { ...now, gone: true, ...(now.list ? { list: [] } : {}) });
          return;
        }
        if (res.status < 500 && res.status !== 429) return;
      } catch (e) {
        console.log(msg.kind + " alert failed", String(e));
      }
      await new Promise((ok) => setTimeout(ok, 1000));
    }
  }
}
