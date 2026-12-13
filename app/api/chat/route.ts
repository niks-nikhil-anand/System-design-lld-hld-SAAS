import { site } from "@/data/site";

const MAX_MESSAGE_LENGTH = 1_200;
const MAX_ASSISTANT_MESSAGE_LENGTH = 6_000;
const MAX_HISTORY = 12;
const RATE_WINDOW_MS = 60_000;
const RATE_LIMIT = 15;

type ChatMessage = { role: "user" | "assistant"; content: string };
type RateEntry = { count: number; resetAt: number };

const rateEntries = new Map<string, RateEntry>();

function limited(ip: string) {
  const now = Date.now();
  const entry = rateEntries.get(ip);
  if (!entry || entry.resetAt <= now) {
    rateEntries.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    if (rateEntries.size > 1_000) {
      for (const [key, value] of rateEntries) if (value.resetAt <= now) rateEntries.delete(key);
    }
    return false;
  }
  entry.count += 1;
  return entry.count > RATE_LIMIT;
}

function localReply(question: string) {
  const q = question.toLowerCase();
  if (/(redis|cache|caching|stampede)/.test(q)) {
    return "A cache keeps frequently requested data close to the application so you avoid a database read on every request. Start with a clear cache-aside flow: read Redis, fall back to the source of truth on a miss, then populate the cache with a TTL. Watch invalidation, hot keys, and stampedes; use jittered TTLs or request coalescing when many callers can miss at once.\n\nA useful next step is to estimate the hit rate and the load that still reaches your database.";
  }
  if (/(load balanc|round.?robin|least connection|health check)/.test(q)) {
    return "A load balancer gives clients one stable entry point and spreads requests across healthy backends. For stateless HTTP services, round-robin is simple; least-connections can help when request durations vary. Add health checks, connection draining, and clear timeout behavior so unhealthy instances stop receiving traffic safely.\n\nThe main trade-off is routing simplicity versus how much live backend state the balancer needs to track.";
  }
  if (/(rate limit|token bucket|leaky bucket|quota)/.test(q)) {
    return "For an API rate limiter, define the key first (user, API key, or IP), then choose the behavior you need. A token bucket allows short bursts while enforcing a long-term average. Store bucket state centrally when requests can land on multiple application instances, and decide how the system behaves if that store is unavailable.\n\nFor a first design, cover the algorithm, atomic updates, distributed consistency, and the 429 response with a Retry-After value.";
  }
  if (/(shard|partition|consistent hash)/.test(q)) {
    return "Sharding splits a dataset across multiple storage nodes so capacity and throughput can grow horizontally. Pick a partition key that distributes load evenly and keeps common queries targeted. Plan for hot partitions, rebalancing, cross-shard queries, and how you preserve ordering or transactions when data spans shards.\n\nConsistent hashing can reduce how many keys move when nodes are added or removed.";
  }
  if (/(interview|system design|design .*system|where (do|should) i start)/.test(q)) {
    return "A solid system design answer is a sequence of decisions: clarify functional and non-functional requirements, estimate scale, define APIs and data models, draw the main request flow, then go deeper on the largest bottleneck. Close by discussing failures, observability, and the trade-offs you chose.\n\nTry stating your availability and latency goals first; they will guide the rest of the design.";
  }
  return "I can help reason through system design, algorithms, caching, load balancing, databases, and interview preparation. In this preview I use a small set of focused engineering guides; configure the server-side OPENAI_API_KEY to enable open-ended AI responses.\n\nTry asking: “When should I use Redis?”, “How does a load balancer handle unhealthy servers?”, or “How do I structure a system design interview answer?”";
}

export async function POST(request: Request) {
  const forwardedFor = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = forwardedFor || request.headers.get("x-real-ip") || "anonymous";
  if (limited(ip)) {
    return Response.json({ error: "You’ve sent several messages in a short time. Please wait a minute and try again." }, { status: 429, headers: { "Cache-Control": "no-store" } });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "That message could not be read. Please try again." }, { status: 400 });
  }

  const messages = (payload as { messages?: unknown })?.messages;
  if (!Array.isArray(messages) || messages.length === 0 || messages.length > MAX_HISTORY) {
    return Response.json({ error: "Send a message to start a conversation." }, { status: 400 });
  }

  const safeMessages: ChatMessage[] = [];
  for (const item of messages) {
    if (!item || typeof item !== "object") return Response.json({ error: "One of those messages was invalid." }, { status: 400 });
    const { role, content } = item as { role?: unknown; content?: unknown };
    if ((role !== "user" && role !== "assistant") || typeof content !== "string" || !content.trim() || content.length > (role === "user" ? MAX_MESSAGE_LENGTH : MAX_ASSISTANT_MESSAGE_LENGTH)) {
      return Response.json({ error: role === "user" ? `Messages must be under ${MAX_MESSAGE_LENGTH} characters.` : "One of those messages was too long to continue." }, { status: 400 });
    }
    safeMessages.push({ role, content: content.trim() });
  }
  const latestUser = [...safeMessages].reverse().find((message) => message.role === "user");
  if (!latestUser) return Response.json({ error: "Send a question to get started." }, { status: 400 });

  const encoder = new TextEncoder();
  const event = (type: string, payload: unknown) => encoder.encode(`event: ${type}\ndata: ${JSON.stringify(payload)}\n\n`);
  const apiKey = process.env.OPENAI_API_KEY;
  const headers = { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-cache, no-transform", Connection: "keep-alive", "X-Accel-Buffering": "no" };

  if (!apiKey) {
    const reply = localReply(latestUser.content);
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(event("meta", { mode: "preview" }));
        // Chunk the preview at the source too, so the normal Fetch/SSE reader
        // exercises the same progressive rendering path as the provider stream.
        // These are genuine incremental stream events, not client-side reveal timers.
        const chunks = reply.match(/\S+\s*/g) || [reply];
        for (const text of chunks) controller.enqueue(event("delta", { text }));
        controller.enqueue(event("done", {}));
        controller.close();
      },
    });
    return new Response(stream, { headers });
  }

  const upstreamAbort = new AbortController();
  let timedOut = false;
  const abortUpstream = () => upstreamAbort.abort();
  if (request.signal.aborted) abortUpstream();
  else request.signal.addEventListener("abort", abortUpstream, { once: true });
  const timeoutId = setTimeout(() => { timedOut = true; abortUpstream(); }, 25_000);

  try {
    const upstream = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        temperature: 0.4,
        max_tokens: 650,
        stream: true,
        messages: [
          { role: "system", content: `You are ORB, the friendly system design and engineering learning assistant for ${site.name}. Give concise, practical explanations with concrete trade-offs. Use Markdown headings, lists, code, and links when helpful. If a question is outside software engineering, say so kindly and redirect to topics on ${site.name}.` },
          ...safeMessages.slice(-8),
        ],
      }),
      signal: upstreamAbort.signal,
      cache: "no-store",
    });
    if (!upstream.ok || !upstream.body) {
      clearTimeout(timeoutId);
      request.signal.removeEventListener("abort", abortUpstream);
      const status = upstream.status === 429 ? 429 : 502;
      return Response.json({ error: status === 429 ? "ORB is busy right now. Please try again in a moment." : "ORB couldn’t start that response. Please try again." }, { status, headers: { "Cache-Control": "no-store" } });
    }

    const reader = upstream.body.getReader();
    const stream = new ReadableStream<Uint8Array>({
      async start(streamController) {
        const decoder = new TextDecoder();
        let buffer = "";
        let hasContent = false;
        let ended = false;
        streamController.enqueue(event("meta", { mode: "ai" }));

        const processLine = (line: string) => {
          if (!line.startsWith("data:")) return false;
          const data = line.slice(5).trim();
          if (data === "[DONE]") return true;
          if (!data) return false;
          const parsed = JSON.parse(data);
          if (parsed.error?.message) throw new Error("ORB couldn’t finish that response. Please try again.");
          const text = parsed.choices?.[0]?.delta?.content;
          if (typeof text === "string" && text) {
            hasContent = true;
            streamController.enqueue(event("delta", { text }));
          }
          return false;
        };

        try {
          while (!ended) {
            const { value, done } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split("\n");
            buffer = lines.pop() || "";
            for (const line of lines) {
              if (processLine(line.replace(/\r$/, ""))) { ended = true; break; }
            }
          }
          buffer += decoder.decode();
          if (buffer.trim()) processLine(buffer.replace(/\r$/, ""));
          if (!ended) throw new Error("The response stream ended early. Please retry.");
          if (!hasContent) throw new Error("ORB returned an empty response. Please try again.");
          if (!request.signal.aborted) {
            streamController.enqueue(event("done", {}));
            streamController.close();
          }
        } catch (error) {
          if (!request.signal.aborted) {
            const message = timedOut ? "ORB took too long to respond. Please retry." : error instanceof Error ? error.message : "ORB couldn’t finish that response. Please try again.";
            streamController.enqueue(event("error", { message }));
            streamController.close();
          }
        } finally {
          clearTimeout(timeoutId);
          request.signal.removeEventListener("abort", abortUpstream);
          reader.releaseLock();
        }
      },
      async cancel(reason) {
        upstreamAbort.abort();
        clearTimeout(timeoutId);
        request.signal.removeEventListener("abort", abortUpstream);
        await reader.cancel(reason).catch(() => undefined);
      },
    });
    return new Response(stream, { headers });
  } catch (error) {
    clearTimeout(timeoutId);
    request.signal.removeEventListener("abort", abortUpstream);
    const status = timedOut || upstreamAbort.signal.aborted ? 504 : 502;
    return Response.json({ error: error instanceof Error && error.name === "AbortError" ? "ORB took too long to respond. Please retry." : "ORB couldn’t connect right now. Please try again." }, { status, headers: { "Cache-Control": "no-store" } });
  }
}
