// SERVER-ONLY. 陪你读书 friend groups: sign-up, receipts, all-pay-first confirmation and per-friend links.
// Rules (Gary, 2026-11-23): max 3 people; 1 = RM200, 2 = RM190 each, 3 = RM180 each; every member pays their own receipt;
// nobody gets access until EVERY member of the group is confirmed; Gary gets one Telegram message when the group is complete.
import { createAdminClient } from "@/lib/supabase/admin";
import { adminChatId, deleteTelegramMessage, editTelegramText, sendReceiptAlbum, sendTelegramButtons, sendTelegramText } from "@/lib/telegram";
import { sendEmail } from "@/lib/community";
import { siteUrl } from "@/lib/site";
import { GROUP_PRICE } from "./calendar";
import { MAX_UPLOAD } from "@/components/programme/upload-guard";

export type Group = {
  id: string; group_no: number; leader_id: string; size: 1 | 2 | 3; price_each: number;
  status: "waiting" | "ready" | "active" | "cancelled"; created_at: string;
};
export type Member = {
  id: string; group_id: string; user_id: string | null; email: string; role: "leader" | "friend";
  receipt_path: string | null; status: "awaiting_receipt" | "receipt_uploaded" | "confirmed" | "rejected";
  link_used_at: string | null; first_ip: string | null; paused: boolean;
};

/** The group (not cancelled) this person already belongs to, as leader or friend. One person, one place. */
async function currentGroupId(userId: string, email: string): Promise<string | null> {
  const admin = createAdminClient();
  const [a, b] = await Promise.all([
    admin.from("programme_members").select("group_id, programme_groups(status)").eq("user_id", userId),
    admin.from("programme_members").select("group_id, programme_groups(status)").eq("email", email.toLowerCase()),
  ]);
  const row = [...(a.data ?? []), ...(b.data ?? [])].find((m: any) => m.programme_groups?.status !== "cancelled");
  return row?.group_id ?? null;
}

/** What a friend needs to see before paying: does the number exist, what each person pays, is there a place left. */
export async function lookUpGroup(userId: string, email: string, groupNo: number): Promise<{ error?: string; groupNo?: number; size?: number; price?: number }> {
  if (!Number.isInteger(groupNo) || groupNo < 1) return { error: "请填组长给你的号码。" };
  const admin = createAdminClient();
  const { data: g } = await admin.from("programme_groups").select("id, group_no, size, price_each, status").eq("group_no", groupNo).maybeSingle();
  if (!g || g.status === "cancelled") return { error: "找不到这个朋友组号码，请向组长确认。" };
  if (g.status === "active") return { error: "这个朋友组已经开通了。" };
  const mine = await currentGroupId(userId, email);
  if (mine && mine !== g.id) return { error: "你已经在另一个朋友组里了。要换组，请找 Gary。" };
  const { count } = await admin.from("programme_members").select("id", { count: "exact", head: true }).eq("group_id", g.id);
  if (!mine && (count ?? 0) >= g.size) return { error: "这个朋友组的名额已经满了。" };
  return { groupNo: g.group_no, size: g.size, price: g.price_each };
}

export async function createGroup(userId: string, email: string, size: number): Promise<{ error?: string; group?: Group }> {
  if (![1, 2, 3].includes(size)) return { error: "最多 3 个人。" };
  const admin = createAdminClient();
  if (await currentGroupId(userId, email)) return { error: "你已经在一个朋友组里了。" };
  const { data: g, error } = await admin.from("programme_groups")
    .insert({ leader_id: userId, size, price_each: GROUP_PRICE[size as 1 | 2 | 3] }).select("*").single();
  if (error || !g) return { error: "建立朋友组失败，请再试一次。" };
  const { error: mErr } = await admin.from("programme_members").insert({ group_id: g.id, user_id: userId, email: email.toLowerCase(), role: "leader" });
  if (mErr) return { error: "建立朋友组失败，请再试一次。" };
  return { group: g as Group };
}

/** Receipt upload for the leader (own group) or a friend (by group number). */
export async function submitReceipt(userId: string, email: string, groupNo: number, file: File | null): Promise<{ error?: string }> {
  if (!file || file.size === 0) return { error: "请选一张收据图片。" };
  if (!file.type.startsWith("image/")) return { error: "收据要是图片（截图或照片）。" };
  if (file.size > MAX_UPLOAD) return { error: "图片太大，请小于 4MB。" };
  const admin = createAdminClient();
  const mail = email.toLowerCase();

  const { data: g } = await admin.from("programme_groups").select("*").eq("group_no", groupNo).maybeSingle();
  if (!g || g.status === "cancelled") return { error: "找不到这个朋友组号码，请向组长确认。" };
  if (g.status === "active") return { error: "这个朋友组已经开通了。" };

  const { data: members } = await admin.from("programme_members").select("*").eq("group_id", g.id);
  let me = (members ?? []).find((m) => m.email === mail);
  if (!me) {
    if (await currentGroupId(userId, mail)) return { error: "你已经在另一个朋友组里了。要换组，请找 Gary。" };
    if ((members ?? []).length >= g.size) return { error: "这个朋友组的名额已经满了。" };
    const { data: created, error } = await admin.from("programme_members")
      .insert({ group_id: g.id, user_id: userId, email: mail, role: "friend" }).select("*").single();
    if (error || !created) return { error: "加入失败，请再试一次。" };
    // two friends can press send at the same moment: whoever is beyond the group's size gives the place back
    const { data: order } = await admin.from("programme_members").select("id").eq("group_id", g.id).order("created_at").order("id");
    if ((order ?? []).findIndex((m) => m.id === created.id) >= g.size) {
      await admin.from("programme_members").delete().eq("id", created.id);
      return { error: "这个朋友组的名额已经满了。" };
    }
    me = created;
  }
  if (me.status === "confirmed") return { error: "你的付款已经确认了。" };

  const ext = (file.type.split("/")[1] || "jpg").replace(/[^a-z0-9]/gi, "").slice(0, 5) || "jpg";
  const path = `programme/${g.group_no}/${me.id}-${Date.now()}.${ext}`;
  const { error: upErr } = await admin.storage.from("receipts").upload(path, file, { contentType: file.type });
  if (upErr) return { error: "上传失败，请再试一次。" };
  await admin.from("programme_members").update({ receipt_path: path, receipt_at: new Date().toISOString(), status: "receipt_uploaded", user_id: userId }).eq("id", me.id);

  await maybeAlertGroupComplete(g.id);
  return {};
}

/** One Telegram message, only when every member's receipt is in. Sent once per group (re-sent after a rejection is fixed). */
export async function maybeAlertGroupComplete(groupId: string) {
  const admin = createAdminClient();
  const { data: g } = await admin.from("programme_groups").select("*").eq("id", groupId).single();
  if (!g || g.status !== "waiting") return;
  const { data: members } = await admin.from("programme_members").select("*").eq("group_id", groupId);
  const ms = members ?? [];
  if (ms.length < g.size || !ms.every((m) => m.status === "receipt_uploaded" || m.status === "confirmed")) return;
  // only the request that flips waiting -> ready sends the alert, so two uploads at once do not send it twice
  const { data: claimed } = await admin.from("programme_groups").update({ status: "ready", alert_sent_at: new Date().toISOString() }).eq("id", groupId).eq("status", "waiting").select("id");
  if (!claimed?.length) return;
  // the receipts themselves go straight into Telegram so Gary does not have to open the website
  const photos: { blob: Blob; filename: string; caption: string }[] = [];
  for (const m of ms) {
    if (!m.receipt_path) continue;
    const { data: file } = await admin.storage.from("receipts").download(m.receipt_path);
    if (file) photos.push({ blob: file, filename: m.receipt_path.split("/").pop() ?? "receipt.jpg", caption: `${m.role === "leader" ? "组长" : "朋友"} · ${m.email} · RM${g.price_each}` });
  }
  const albumIds = await sendReceiptAlbum(photos);
  const buttonId = await sendTelegramButtons(
    `📚 陪你读书 · 朋友组 ${g.group_no}（${g.size} 人，每人 RM${g.price_each}）
全部收据都交齐了，上面是每个人的收据。
金额都对就按确认，全组同时开通。有不对的，到网站按「这张收据不对」。`,
    [{ text: "✅ 确认全部", callback_data: `g:${g.id}` }, { text: "去网站处理", url: `${siteUrl()}/admin/programme-groups` }],
  );
  // remembered so the receipt photos can be removed from Telegram once the group is decided
  await admin.from("programme_groups").update({ telegram_msgs: { album: albumIds, button: buttonId } }).eq("id", groupId);
}

/** Gary confirms the whole group at once. Nothing opens for anyone until this runs. */
export async function confirmGroup(groupId: string): Promise<{ error?: string; groupNo?: number }> {
  const admin = createAdminClient();
  const { data: g } = await admin.from("programme_groups").select("*").eq("id", groupId).single();
  if (!g) return { error: "找不到这个朋友组。" };
  if (g.status === "active") return { groupNo: g.group_no };
  if (g.status === "cancelled") return { error: "这个朋友组已经取消了。" };
  const { data: members } = await admin.from("programme_members").select("*").eq("group_id", groupId);
  const ms = members ?? [];
  if (ms.length < g.size || !ms.every((m) => m.receipt_path)) return { error: "还有人没交收据，不能确认。" };
  // claim the activation first: a double tap (or Telegram sending the tap again) must not email everyone twice
  const { data: claimed } = await admin.from("programme_groups").update({ status: "active", activated_at: new Date().toISOString() }).eq("id", groupId).in("status", ["waiting", "ready"]).select("id");
  if (!claimed?.length) return { groupNo: g.group_no };
  const { error: mErr } = await admin.from("programme_members").update({ status: "confirmed" }).eq("group_id", groupId);
  if (mErr) {
    await admin.from("programme_groups").update({ status: "ready", activated_at: null }).eq("id", groupId);
    return { error: "确认失败，请再试一次。" };
  }
  await clearTelegramReceipts(g.telegram_msgs, `✅ 朋友组 ${g.group_no} 已确认，全组开通。`);
  await emailActivated(ms.map((m) => m.email));
  return { groupNo: g.group_no };
}

/** The student whose receipt was rejected is told, with the way back to upload a new one. Same open-switch rule as the activation email, so nobody gets a link to a page that does not exist yet. */
async function emailRejected(to: string, groupId: string) {
  if (process.env.PROGRAMME_OPEN !== "true") return;
  const { data: g } = await createAdminClient().from("programme_groups").select("group_no, price_each").eq("id", groupId).single();
  if (!g) return;
  const button = "display:inline-block;background:#B85C38;color:white;padding:12px 24px;border-radius:999px;text-decoration:none;font-weight:500;margin:16px 0;";
  await sendEmail(
    to,
    "请重新上传收据 · Please resubmit your receipt",
    `<h2 style="color:#3B2F26;margin:0 0 12px;">你的收据没通过</h2>
     <p style="color:#3B2F26;line-height:1.6;">我们无法确认你的付款收据（朋友组 ${g.group_no}，RM${g.price_each}）。请检查金额，用这个邮箱登录，重新上传一张清楚的截图。</p>
     <p style="color:#3B2F26;line-height:1.6;">We couldn't verify your payment receipt (group ${g.group_no}, RM${g.price_each}). Please check the amount, sign in with this email and resubmit a clear screenshot.</p>
     <a href="${siteUrl()}/programme/join" style="${button}">重新上传 · Upload again</a>
     <p style="color:#8a8a8a;font-size:12px;margin-top:24px;">— Gary</p>`,
  );
}

/** Everyone in the group is told by email that their account is active. Only sent once the programme is open to students. */
async function emailActivated(emails: string[]) {
  if (process.env.PROGRAMME_OPEN !== "true") return;
  const link = `${siteUrl()}/programme`;
  const button = "display:inline-block;background:#B85C38;color:white;padding:12px 24px;border-radius:999px;text-decoration:none;font-weight:500;margin:16px 0;";
  for (const to of emails) {
    await sendEmail(
      to,
      "你的陪你读书开通了 · Your 陪你读书 is active",
      `<h2 style="color:#3B2F26;margin:0 0 12px;">你的陪你读书开通了 🎉</h2>
       <p style="color:#3B2F26;line-height:1.6;">你的付款已经确认，账号现在就可以用。用这个邮箱登录，选好州属和年级，就能看到你的日历和今天的任务。</p>
       <p style="color:#3B2F26;line-height:1.6;">Your payment is confirmed and your account is active. Sign in with this email, choose your state and form, and your calendar is ready.</p>
       <a href="${link}" style="${button}">开始 · Start</a>
       <p style="color:#3B2F26;line-height:1.6;font-size:13px;">这个账号只给你一个人用，请不要把账号借给别人。 This account is only for you, please do not share it.</p>
       <p style="color:#8a8a8a;font-size:12px;margin-top:24px;">— Gary</p>`,
    );
  }
}

/** After a decision the receipt photos are removed from Telegram; only a short text line stays (same habit as the order receipts). */
async function clearTelegramReceipts(msgs: { album?: number[]; button?: number | null } | null, line: string) {
  const chat = adminChatId();
  if (!chat || !msgs) return;
  for (const id of msgs.album ?? []) await deleteTelegramMessage(chat, id);
  if (msgs.button) await editTelegramText(chat, msgs.button, line);
}

/** Reject one member's receipt: the group goes back to waiting and the alert will fire again once it is re-uploaded. */
export async function rejectMember(memberId: string): Promise<{ error?: string }> {
  const admin = createAdminClient();
  const { data: m } = await admin.from("programme_members").select("group_id, receipt_path, email").eq("id", memberId).single();
  if (m) {
    const { data: gg } = await admin.from("programme_groups").select("telegram_msgs, group_no, status").eq("id", m.group_id).single();
    if (gg && gg.status !== "active") await clearTelegramReceipts(gg.telegram_msgs, `↩️ 朋友组 ${gg.group_no} 有收据被退回，等重新上传。`);
  }
  if (!m) return { error: "找不到这位成员。" };
  const { data: gs } = await admin.from("programme_groups").select("status").eq("id", m.group_id).single();
  if (gs?.status === "active") return { error: "已经开通的组不能退收据。" };
  if (m.receipt_path) await admin.storage.from("receipts").remove([m.receipt_path]);
  // email only when this request is the one that took the receipt away, so a double click sends one email
  const { data: changed } = await admin.from("programme_members").update({ status: "rejected", receipt_path: null }).eq("id", memberId).not("receipt_path", "is", null).select("id");
  await admin.from("programme_groups").update({ status: "waiting" }).eq("id", m.group_id).neq("status", "active");
  if (changed?.length) await emailRejected(m.email, m.group_id);
  return {};
}

/** Gary takes a friend out of a group that is not open yet (typed the wrong number, a stranger, or changed their mind): the place is free again. */
export async function removeMember(memberId: string): Promise<{ error?: string }> {
  const admin = createAdminClient();
  const { data: m } = await admin.from("programme_members").select("group_id, role, receipt_path").eq("id", memberId).single();
  if (!m) return { error: "找不到这位成员。" };
  if (m.role === "leader") return { error: "组长要用「取消整个组」。" };
  const { data: g } = await admin.from("programme_groups").select("telegram_msgs, group_no, status").eq("id", m.group_id).single();
  if (!g || g.status === "active") return { error: "已经开通的组不能移出成员。" };
  await clearTelegramReceipts(g.telegram_msgs, `↩️ 朋友组 ${g.group_no} 移出了一位成员。`);
  if (m.receipt_path) await admin.storage.from("receipts").remove([m.receipt_path]);
  await admin.from("programme_members").delete().eq("id", memberId);
  await admin.from("programme_groups").update({ status: "waiting" }).eq("id", m.group_id).neq("status", "active");
  return {};
}

/** Gary cancels a group that is not open yet (for example to start again with a different size). Receipts are kept, so he can still check what was paid. */
export async function cancelGroup(groupId: string): Promise<{ error?: string }> {
  const admin = createAdminClient();
  const { data: g } = await admin.from("programme_groups").select("telegram_msgs, group_no, status").eq("id", groupId).single();
  if (!g || g.status === "active") return { error: "已经开通的组不能取消。" };
  await clearTelegramReceipts(g.telegram_msgs, `🚫 朋友组 ${g.group_no} 已取消。`);
  await admin.from("programme_groups").update({ status: "cancelled" }).eq("id", groupId).neq("status", "active");
  return {};
}

export async function myGroup(userId: string) {
  const admin = createAdminClient();
  const { data: mine } = await admin.from("programme_members").select("group_id, programme_groups(status)").eq("user_id", userId);
  const gid = (mine ?? []).find((m: any) => m.programme_groups?.status !== "cancelled")?.group_id;
  if (!gid) return null;
  const { data: g } = await admin.from("programme_groups").select("*").eq("id", gid).single();
  const { data: members } = await admin.from("programme_members").select("*").eq("group_id", gid).order("created_at");
  return g ? { group: g as Group, members: (members ?? []) as Member[] } : null;
}

/** A paid, confirmed place: everyone in a confirmed group (leader and friends alike), unless Gary paused them. */
export async function hasPlace(userId: string) {
  const { data } = await createAdminClient().from("programme_members")
    .select("status, paused, programme_groups(status)").eq("user_id", userId).eq("status", "confirmed");
  return (data ?? []).some((m: any) => m.programme_groups?.status === "active" && !m.paused && true);
}


/** "ab***@gmail.com": classmates in a friend group can see who has paid, without seeing each other's full email. */
export function maskEmail(e: string) {
  const [u, d] = e.split("@");
  return `${u.slice(0, 2)}***@${d ?? ""}`;
}
