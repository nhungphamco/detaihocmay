const DEFAULT_BACKEND = 'http://127.0.0.1:8770';
const backendInp = document.getElementById('backendUrl');
const liveInp = document.getElementById('liveApiUrl');
const out = document.getElementById('out');

chrome.storage.local.get(['backendUrl', 'liveApiUrl'], (res) => {
  backendInp.value = res.backendUrl || DEFAULT_BACKEND;
  liveInp.value = res.liveApiUrl || '';
  updateLinks();
});

function updateLinks() {
  const base = (backendInp.value.trim() || DEFAULT_BACKEND).replace(/\/+$/, '');
  document.getElementById('openShopSim').href = `${base}/shop-preview`;
  document.getElementById('openWebDemo').href = base;
}

function saveConfig() {
  chrome.storage.local.set({
    backendUrl: backendInp.value.trim() || DEFAULT_BACKEND,
    liveApiUrl: liveInp.value.trim(),
  });
  updateLinks();
}

backendInp.addEventListener('change', saveConfig);
liveInp.addEventListener('change', saveConfig);

document.getElementById('runBtn').addEventListener('click', async () => {
  saveConfig();
  out.innerHTML = '<div style="color:#2563eb;font-weight:700">⏳ Đang phân tích trang hiện tại...</div>';
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) throw new Error('Không tìm thấy tab đang mở.');
    chrome.tabs.sendMessage(tab.id, { type: 'EXTRACT_AND_ANALYZE' }, (res) => {
      if (chrome.runtime.lastError) {
        out.innerHTML = `<div style="color:#b45309">Hãy mở trang sản phẩm Shopee hoặc bấm <b>Mở Shop Demo</b> rồi thử lại!</div>`;
        return;
      }
      if (!res?.ok) {
        out.innerHTML = `<div style="color:#b91c1c">${res?.error || 'Không phân tích được trang này.'}</div>`;
        return;
      }
      const rep = res.report;
      const col = rep.tier === 'bad' ? '#b91c1c' : rep.tier === 'warn' ? '#b45309' : '#15803d';
      out.innerHTML = `
        <div style="margin-top:6px;padding:8px;border-radius:8px;background:#f8fafc;border:1px solid #e2e8f0">
          <b style="color:${col}">${rep.verdict_label}</b><br/>
          ⭐ ${rep.shop_rating}★ ↔ <b style="color:${col}">${rep.trust_score}/100</b> (${rep.ok_count}/${rep.valid_count} khớp)<br/>
          <span style="color:#64748b;font-size:11.5px">Đã mở bảng kết quả chi tiết ngay trên trang!</span>
        </div>`;
    });
  } catch (err) {
    out.innerHTML = `<div style="color:#b91c1c">❌ ${err.message}</div>`;
  }
});
