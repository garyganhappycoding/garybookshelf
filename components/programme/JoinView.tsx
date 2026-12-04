"use client";
import Link from "@/components/Link";
import { useActionState, useState } from "react";
import { GROUP_PRICE } from "@/lib/programme/calendar";
import { createGroupAction, lookUpAction, receiptAction, type ActionResult } from "@/app/programme/join/actions";
import { clearFiles, tooBig } from "./upload-guard";

export type GroupView = {
  groupNo: number; size: number; price: number; status: "waiting" | "ready" | "active" | "cancelled"; isLeader: boolean; canEnter: boolean;
  members: { id: string; email: string; role: "leader" | "friend"; status: string; me: boolean}[];
};

const STATUS_ZH: Record<string, string> = {
  awaiting_receipt: "还没交收据", receipt_uploaded: "收据已交，等 Gary", confirmed: "已确认", rejected: "收据没通过，请重新上传",
};
const init: ActionResult = {};

/** Where to pay and how much. Same Touch 'n Go QR as the shop. */
function PayBox({ price }: { price: number }) {
  const qr = process.env.NEXT_PUBLIC_TNG_QR_IMAGE || "/tng-qr.png";
  return (
    <div className="rounded-xl bg-cream/60 p-4 text-center">
      <p className="text-sm text-ink/70">第 1 步：用 Touch 'n Go 或银行 app 扫码付款</p>
      <p className="my-1 text-3xl font-bold text-clay-700">RM{price}</p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={qr} alt="Gary 的 Touch 'n Go 付款二维码" className="mx-auto w-56 max-w-full rounded-lg" />
      <p className="mt-1 text-sm text-ink/70">收款人：{process.env.NEXT_PUBLIC_TNG_NAME || "Gary Gan"}</p>
      <a href={qr} download="garybookshelf-tng-qr.png" className="mt-1 inline-block py-2 text-sm text-clay-700 underline">用同一部手机付款？先存下二维码</a>
    </div>
  );
}

function Receipt({ groupNo, price }: { groupNo: number; price: number }) {
  const [state, action, pending] = useActionState(receiptAction, init);
  const [big, setBig] = useState(false);
  return (
    <div className="space-y-3">
      <PayBox price={price} />
      <form action={action} onSubmit={(e) => { if (tooBig(e.currentTarget)) { e.preventDefault(); clearFiles(e.currentTarget); setBig(true); } else setBig(false); }} className="space-y-3">
        <input type="hidden" name="group_no" value={groupNo} />
        <label className="block text-sm font-medium">第 2 步：上传付款收据的截图
          <input type="file" name="receipt" accept="image/*" required className="mt-1 block w-full text-sm font-normal" />
        </label>
        <button type="submit" disabled={pending} className="btn-primary min-h-12 w-full text-sm disabled:opacity-50">{pending ? "上传中…" : "送出收据"}</button>
        {big && <p role="alert" className="text-sm text-red-700">图片超过 4MB，送不出去。请换小一点的图片（截图通常就可以）。</p>}
        {state.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
        {state.ok && <p role="status" className="text-sm text-sage-600">收据已送出。</p>}
      </form>
    </div>
  );
}

/** A friend types the leader's number first, so the right amount shows before they pay. */
function Friend() {
  const [found, action, pending] = useActionState(lookUpAction, {});
  return (
    <div className="card mb-4 space-y-3">
      <form action={action} className="space-y-3">
        <label className="block font-medium">朋友组号码（向组长拿）
          <input name="group_no" inputMode="numeric" required defaultValue={found.groupNo} className="mt-1 w-full rounded-lg border border-ink/20 bg-white px-3 py-2 text-base font-normal" />
        </label>
        <button type="submit" disabled={pending} className={`${found.groupNo ? "btn-secondary" : "btn-primary"} min-h-12 w-full text-sm disabled:opacity-50`}>{pending ? "查看中…" : "看要付多少"}</button>
        {found.error && <p role="alert" className="text-sm text-red-700">{found.error}</p>}
      </form>
      {found.groupNo && found.price && (
        <div className="space-y-3 border-t border-ink/10 pt-3">
          <p className="text-sm">朋友组 {found.groupNo} · {found.size} 人 · 每人 RM{found.price}</p>
          <Receipt key={found.groupNo} groupNo={found.groupNo} price={found.price} />
        </div>
      )}
    </div>
  );
}

function NewGroup() {
  const [state, action, pending] = useActionState(createGroupAction, init);
  const [size, setSize] = useState(3);
  return (
    <form action={action} className="card mb-4">
      <p className="font-medium mb-2">我们几个人？（最多 3 个人）</p>
      <input type="hidden" name="size" value={size} />
      <div role="radiogroup" aria-label="人数" className="space-y-2 mb-2">
        {[1, 2, 3].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={size === n} onClick={() => setSize(n)}
            className={`flex min-h-12 w-full items-center justify-between rounded-xl border px-4 text-sm ${size === n ? "border-clay-600 bg-clay-400/20 font-semibold text-clay-700" : "border-ink/15 bg-white"}`}>
            <span>{size === n ? "● " : "○ "}{n === 1 ? "我一个人" : `${n} 人`}</span><span>每人 RM{GROUP_PRICE[n as 1 | 2 | 3]}</span>
          </button>
        ))}
      </div>
      <p className="text-sm text-ink/60 mb-3">2 人每人少 5%，3 人每人少 10%。</p>
      <button type="submit" disabled={pending} className="btn-primary min-h-12 w-full text-sm disabled:opacity-50">建立我的朋友组</button>
      {state.error && <p role="alert" className="text-sm text-red-700 mt-2">{state.error}</p>}
    </form>
  );
}

export default function JoinView({ group }: { group: GroupView | null }) {
  const mine = group?.members.find((m) => m.me);
  const [who, setWho] = useState<"leader" | "friend">("leader"); // one question first, then only that form

  return (
    <div>
      <h1 className="text-2xl font-medium mb-1">加入陪你读书</h1>
      <p className="text-sm text-ink/60 mb-2">一年 RM200，大约每个上课日 RM1。</p>
      <p className="text-xs text-ink/60 mb-4"><b>付款之后不能退款</b>，请想清楚再报名。</p>

      {!group ? (
        <>
          <p className="mb-2 font-medium">你是哪一位？</p>
          <div className="mb-4 grid grid-cols-2 rounded-full border border-ink/10 bg-white p-1 text-sm" role="tablist">
            {([["leader", "我先报名（组长）"], ["friend", "朋友给了我号码"]] as const).map(([k, l]) => (
              <button key={k} type="button" role="tab" aria-selected={who === k} onClick={() => setWho(k)} className={`min-h-11 rounded-full ${who === k ? "bg-clay-400/30 font-semibold text-clay-700" : "text-ink/60"}`}>{l}</button>
            ))}
          </div>
          {who === "leader" ? <NewGroup /> : <Friend />}
          <div className="card text-sm space-y-2">
            <p className="font-medium">怎么运作</p>
            <ol className="list-decimal pl-5 space-y-1">
              <li>组长选人数，拿到一个朋友组号码，发给朋友。</li>
              <li>每个人按这个价钱各自付款，各自上传自己的收据。</li>
              <li>全部人的收据都交齐，Gary 才会收到通知，一次确认全部。</li>
              <li>确认之后，我们会发一封邮件通知每个人账号已开通，直接登录就能用，不需要任何链接。</li>
            </ol>
            <p className="rounded-lg bg-clay-400/15 p-3"><b>只要有一个人没付款，大家都不能开始。</b>等最后一位付款并被确认，全组同时开通。</p>
          </div>
        </>
      ) : (
        <>
          <div className="card mb-4">
            <p className="text-sm text-ink/60">朋友组号码</p>
            <p className="text-3xl font-semibold tabular-nums">{group.groupNo}</p>
            <p className="text-sm text-ink/70 mt-1">{group.size} 人 · 每人 RM{group.price}</p>
            <p className="mt-2 text-sm">
              {group.status === "active" ? "✅ 已开通。" : group.status === "ready" ? "全部收据已交齐，等 Gary 确认。" : "还在等大家交收据。没交齐之前，谁都还不能开始。"}
            </p>
          </div>

          {group.canEnter && (
            <Link href="/programme" className="btn-primary mb-4 flex min-h-12 items-center justify-center text-base">进入陪你读书 →</Link>
          )}
          <div className="card mb-4">
            <p className="font-medium mb-2">成员（{group.members.length}/{group.size}）</p>
            <ul className="space-y-3 text-sm">
              {group.members.map((m) => (
                <li key={m.id}>
                  <div className="flex flex-wrap justify-between gap-2">
                    <span>{m.role === "leader" ? "组长" : "朋友"} · {m.email}{m.me ? "（我）" : ""}</span>
                    <span className={m.status === "awaiting_receipt" || m.status === "rejected" ? "text-clay-700" : "text-sage-600"}>
                      {m.status === "awaiting_receipt" || m.status === "rejected" ? "⏳ " : "✅ "}{STATUS_ZH[m.status] ?? m.status}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
            {Array.from({ length: Math.max(0, group.size - group.members.length) }, (_, i) => (
              <p key={i} className="text-sm text-clay-700 mt-3">⏳ 还有一位朋友没加入 · 把号码 {group.groupNo} 发给 TA，请 TA 尽快上传收据</p>
            ))}
            {group.status !== "active" && <p className="text-xs text-ink/60 mt-3">大家都交了收据、Gary 确认之后，全组同时开通。看到还有人没交，可以提醒 TA 快一点。</p>}
          </div>

          {group.status !== "active" && mine && (mine.status === "awaiting_receipt" || mine.status === "rejected") && (
            <div className="card"><p className="font-medium mb-2">付款并上传我的收据</p><Receipt groupNo={group.groupNo} price={group.price} /></div>
          )}
        </>
      )}
    </div>
  );
}
