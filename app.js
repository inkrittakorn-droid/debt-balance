(() => {
  "use strict";
  const config = window.DEBT_APP_CONFIG || {};
  const lookupForm = document.getElementById("lookup-form");
  const lookupButton = document.getElementById("lookup-button");
  const lookupStatus = document.getElementById("lookup-status");
  const resultPanel = document.getElementById("result-panel");
  const dialog = document.getElementById("admin-dialog");
  const adminForm = document.getElementById("admin-form");
  const adminStatus = document.getElementById("admin-status");
  const money = new Intl.NumberFormat("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  function setStatus(el, message, success = false) {
    el.textContent = message;
    el.classList.toggle("success", success);
  }
  function formatMoney(value) {
    const amount = Number(value);
    return Number.isFinite(amount) ? money.format(amount) : "0.00";
  }
  async function api(action, data) {
    if (!config.apiUrl || !/^https:\/\/script\.google\.com\/macros\/s\//.test(config.apiUrl)) {
      throw new Error("ยังไม่ได้ตั้งค่า URL ของ Google Apps Script ในไฟล์ config.js");
    }
    const response = await fetch(config.apiUrl, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ action, ...data })
    });
    if (!response.ok) throw new Error("เชื่อมต่อบริการไม่ได้ กรุณาลองใหม่อีกครั้ง");
    const payload = await response.json();
    if (!payload.ok) throw new Error(payload.message || "ไม่สามารถดำเนินการได้");
    return payload.data;
  }
  function renderResult(item) {
    resultPanel.hidden = false;
    resultPanel.innerHTML = "";
    const top = document.createElement("div"); top.className = "result-top";
    const identity = document.createElement("div");
    const name = document.createElement("div"); name.className = "result-name"; name.textContent = item.name;
    const account = document.createElement("div"); account.className = "result-account"; account.textContent = `บัญชี ${item.account}`;
    identity.append(name, account);
    const badge = document.createElement("span"); badge.className = "result-badge"; badge.textContent = Number(item.balance) <= 0 ? "ชำระครบแล้ว" : "สถานะปกติ";
    top.append(identity, badge);
    const label = document.createElement("div"); label.className = "balance-label"; label.textContent = "ยอดคงเหลือทั้งหมด";
    const amount = document.createElement("div"); amount.className = "balance-amount"; amount.append(document.createTextNode(formatMoney(item.balance) + " "));
    const currency = document.createElement("small"); currency.textContent = "บาท"; amount.append(currency);
    const stats = document.createElement("div"); stats.className = "result-stats";
    [["ยอดตั้งต้น", item.principal], ["ชำระแล้ว", item.paid], ["อัปเดตล่าสุด", item.updatedAt || "—"]].forEach(([labelText, value]) => {
      const stat = document.createElement("div"); stat.className = "result-stat"; stat.append(document.createTextNode(labelText));
      const strong = document.createElement("strong"); strong.textContent = typeof value === "number" ? `${formatMoney(value)} บ.` : value; stat.append(strong); stats.append(stat);
    });
    resultPanel.append(top, label, amount, stats);
    if (item.dueDate) { const due = document.createElement("div"); due.className = "result-due"; due.textContent = `กำหนดชำระ: ${item.dueDate}`; resultPanel.append(due); }
  }

  lookupForm.addEventListener("submit", async event => {
    event.preventDefault(); setStatus(lookupStatus, ""); resultPanel.hidden = true;
    lookupButton.disabled = true; lookupButton.querySelector("span").textContent = "กำลังตรวจสอบ…";
    try {
      const data = await api("lookup", { account: document.getElementById("account").value.trim(), pin: document.getElementById("pin").value.trim() });
      renderResult(data);
    } catch (error) { setStatus(lookupStatus, error.message); }
    finally { lookupButton.disabled = false; lookupButton.querySelector("span").textContent = "ตรวจสอบยอดคงเหลือ"; }
  });

  document.getElementById("admin-open").addEventListener("click", () => dialog.showModal());
  adminForm.addEventListener("submit", async event => {
    event.preventDefault(); setStatus(adminStatus, "");
    const submit = adminForm.querySelector("button[type=submit]"); submit.disabled = true;
    try {
      await api("addAccount", {
        token: document.getElementById("admin-token").value,
        account: document.getElementById("new-account").value.trim(),
        name: document.getElementById("new-name").value.trim(),
        pin: document.getElementById("new-pin").value,
        principal: Number(document.getElementById("new-principal").value),
        paid: Number(document.getElementById("new-paid").value),
        dueDate: document.getElementById("new-due").value
      });
      setStatus(adminStatus, "เพิ่มบัญชีลงชีตเรียบร้อยแล้ว", true); adminForm.reset();
    } catch (error) { setStatus(adminStatus, error.message); }
    finally { submit.disabled = false; }
  });
})();
