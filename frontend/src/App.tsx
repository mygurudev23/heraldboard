import { useState, useEffect } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { formatDistanceToNow, shortAddr, formatUSDC } from "./utils";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ABI = [
  { name: "publish", type: "function", stateMutability: "payable", inputs: [{ name: "title", type: "string" }, { name: "body", type: "string" }, { name: "link", type: "string" }, { name: "category", type: "string" }, { name: "durationDays", type: "uint256" }], outputs: [{ name: "", type: "uint256" }] },
  { name: "getActive", type: "function", stateMutability: "view", inputs: [{ name: "count", type: "uint256" }], outputs: [{ name: "authors", type: "address[]" }, { name: "titles", type: "string[]" }, { name: "bodies", type: "string[]" }, { name: "links", type: "string[]" }, { name: "categories", type: "string[]" }, { name: "paids", type: "uint256[]" }, { name: "expiresAts", type: "uint256[]" }] },
  { name: "feeFor", type: "function", stateMutability: "pure", inputs: [{ name: "days_", type: "uint256" }], outputs: [{ name: "", type: "uint256" }] },
  { name: "total", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },
] as const;

const ACCENT = "#fb7185";
const CATEGORIES = ["Announcement", "Launch", "Community", "Job", "Event", "Partnership", "Other"];

export default function App() {
  const { address } = useAccount();
  const [tab, setTab] = useState<"board" | "post">("board");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [link, setLink] = useState("");
  const [category, setCategory] = useState("Announcement");
  const [days, setDays] = useState(3);
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();

  const { writeContract, isPending } = useWriteContract();
  const { isSuccess } = useWaitForTransactionReceipt({ hash: txHash });
  const { data: totalData } = useReadContract({ address: ADDR, abi: ABI, functionName: "total" });
  const { data: active, refetch } = useReadContract({ address: ADDR, abi: ABI, functionName: "getActive", args: [BigInt(30)] });
  const { data: fee } = useReadContract({ address: ADDR, abi: ABI, functionName: "feeFor", args: [BigInt(days)] });

  useEffect(() => { if (isSuccess) { refetch(); setTitle(""); setBody(""); setLink(""); setTxHash(undefined); setTab("board"); } }, [isSuccess]);

  function doPublish() {
    if (!fee) return;
    writeContract({ address: ADDR, abi: ABI, functionName: "publish", args: [title, body, link, category, BigInt(days)], value: fee }, { onSuccess: h => setTxHash(h) });
  }

  const authors = (active as any)?.[0] ?? [];
  const titles = (active as any)?.[1] ?? [];
  const bodies = (active as any)?.[2] ?? [];
  const links = (active as any)?.[3] ?? [];
  const categories = (active as any)?.[4] ?? [];
  const paids = (active as any)?.[5] ?? [];
  const expires = (active as any)?.[6] ?? [];

  const CAT_COLORS: Record<string, string> = { Announcement: "#f472b6", Launch: "#a78bfa", Community: "#38bdf8", Job: "#4ade80", Event: "#fbbf24", Partnership: "#fb923c", Other: "#64748b" };

  return (
    <div style={{ minHeight: "100vh", background: "#080b14" }}>
      <div style={{ maxWidth: 600, margin: "0 auto", padding: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 700, color: ACCENT }}>📢 HeraldBoard</div>
            <div style={{ fontSize: 12, color: "#64748b" }}>{authors.length} active posts • {totalData?.toString() ?? "0"} all time</div>
          </div>
          <ConnectButton />
        </div>

        <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
          {(["board", "post"] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} style={{ flex: 1, padding: 8, borderRadius: 8, border: "none", cursor: "pointer", background: tab === t ? ACCENT : "#1e293b", color: "#fff", fontWeight: 600, fontSize: 13 }}>
              {t === "board" ? "📋 Board" : "📝 Post Announcement"}
            </button>
          ))}
        </div>

        {tab === "board" && (
          <div>
            {authors.length === 0 ? (
              <div style={{ textAlign: "center", color: "#64748b", padding: 40 }}>Board is empty. Post the first announcement!</div>
            ) : (
              authors.map((_: any, i: number) => (
                <div key={i} style={{ background: "#1e293b", borderRadius: 12, padding: "16px 18px", marginBottom: 12, borderLeft: `3px solid ${CAT_COLORS[categories[i]] ?? "#64748b"}` }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
                    <div>
                      <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 10, background: (CAT_COLORS[categories[i]] ?? "#64748b") + "22", color: CAT_COLORS[categories[i]] ?? "#64748b", fontWeight: 600 }}>{categories[i]}</span>
                      <div style={{ fontWeight: 700, color: "#e2e8f0", fontSize: 16, marginTop: 6 }}>{titles[i]}</div>
                    </div>
                    <div style={{ fontSize: 11, color: "#64748b", textAlign: "right" }}>
                      <div>{formatUSDC(paids[i])} USDC</div>
                      <div style={{ color: "#475569" }}>until {formatDistanceToNow(Number(expires[i]))}</div>
                    </div>
                  </div>
                  <div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 10, lineHeight: 1.5 }}>{bodies[i]}</div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    {links[i] ? (
                      <a href={links[i]} target="_blank" rel="noopener noreferrer" style={{ color: ACCENT, fontSize: 13, textDecoration: "none", fontWeight: 600 }}>🔗 Learn more →</a>
                    ) : <div />}
                    <span style={{ fontSize: 11, color: "#475569" }}>by {shortAddr(authors[i])}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === "post" && (
          <div style={{ background: "#1e293b", borderRadius: 12, padding: 20 }}>
            {!address ? <div style={{ textAlign: "center", color: "#64748b", padding: 24 }}>Connect wallet to post</div> : (
              <>
                <div style={{ marginBottom: 12 }}>
                  <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 6 }}>Category</div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {CATEGORIES.map(c => (
                      <button key={c} onClick={() => setCategory(c)} style={{ padding: "5px 10px", borderRadius: 14, border: "none", background: category === c ? CAT_COLORS[c] : "#334155", color: "#fff", cursor: "pointer", fontSize: 11, fontWeight: category === c ? 700 : 400 }}>{c}</button>
                    ))}
                  </div>
                </div>
                <div style={{ marginBottom: 12 }}>
                  <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 6 }}>Title</div>
                  <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Your announcement headline" style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 14, boxSizing: "border-box" }} />
                </div>
                <div style={{ marginBottom: 12 }}>
                  <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 6 }}>Body</div>
                  <textarea value={body} onChange={e => setBody(e.target.value)} placeholder="Details of your announcement..." rows={4} style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, resize: "vertical", boxSizing: "border-box" }} />
                </div>
                <div style={{ marginBottom: 12 }}>
                  <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 6 }}>Link (optional)</div>
                  <input value={link} onChange={e => setLink(e.target.value)} placeholder="https://..." style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box" }} />
                </div>
                <div style={{ marginBottom: 18 }}>
                  <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 8 }}>Duration: <span style={{ color: ACCENT }}>{days}d</span> — Fee: <span style={{ color: ACCENT }}>{fee ? formatUSDC(fee) : "..."} USDC</span></div>
                  <input type="range" min={1} max={30} value={days} onChange={e => setDays(Number(e.target.value))} style={{ width: "100%", accentColor: ACCENT }} />
                </div>
                <button onClick={doPublish} disabled={!title || !body || !fee || isPending} style={{ width: "100%", padding: 12, background: title && body ? ACCENT : "#334155", color: "#fff", border: "none", borderRadius: 8, cursor: title && body ? "pointer" : "not-allowed", fontWeight: 700, fontSize: 15 }}>
                  {isPending ? "Publishing..." : isSuccess ? "✅ Published!" : `Publish — ${fee ? formatUSDC(fee) : "..."} USDC`}
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
