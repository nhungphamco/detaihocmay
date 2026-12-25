(() => {
  if (window.__xaiInconsistencyExtInjected) return;
  window.__xaiInconsistencyExtInjected = true;

  const DEFAULT_BACKEND = 'http://127.0.0.1:8770';

  function esc(s) {
    return String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // Extract visible product & reviews from either local /shop-preview or Shopee VN DOM
  function extractPageData() {
    // 1. Local Shop Preview simulator (100% deterministic for offline defense demo)
    const simTitle = document.querySelector('[data-xai-title]');
    if (simTitle) {
      const reviews = Array.from(document.querySelectorAll('[data-xai-review]')).map((el) => ({
        rating: Number(el.dataset.xaiRevRating || 5),
        variant: el.dataset.xaiRevVariant || '',
        comment: el.querySelector('[data-xai-rev-text]')?.textContent?.trim() || '',
        review_image_url: el.querySelector('[data-xai-rev-img]')?.src || '',
      }));
      return {
        source: 'Shop Demo cục bộ',
        product_name: simTitle.textContent.trim(),
        ad_text: document.querySelector('[data-xai-ad-desc]')?.textContent?.trim() || simTitle.textContent.trim(),
        shop_rating: Number(document.querySelector('[data-xai-rating]')?.textContent?.trim() || 4.9),
        ad_image_url: document.querySelector('[data-xai-ad-image]')?.src || '',
        reviews: reviews.filter((r) => r.comment),
      };
    }

    // 2. Live Shopee VN Product Page DOM extraction (reads only what user already sees)
    const titleEl =
      document.querySelector('h1') ||
      document.querySelector('[data-sqe="name"] span') ||
      document.querySelector('meta[property="og:title"]');
    const productName = (titleEl?.textContent || titleEl?.content || document.title || 'Sản phẩm đang xem').trim();

    let shopRating = null;
    const ratingCandidates = document.querySelectorAll('div, span, button');
    for (const el of ratingCandidates) {
      if (el.children.length === 0) {
        const t = el.textContent.trim();
        if (/^[1-5]\.[0-9]$/.test(t)) {
          shopRating = Number(t);
          break;
        }
      }
    }

    const reviewEls = document.querySelectorAll(
      '.shopee-product-rating, [data-cmtid], .product-rating-overview__review, [class*="shopee-product-rating__main"]'
    );
    const seen = new Set();
    const reviews = [];

    for (const el of reviewEls) {
      const textEl =
        el.querySelector('.Rk6V\\+3, .YNedHA, [class*="rating__content"], [class*="review-content"]') || el;
      const rawTxt = (textEl.innerText || textEl.textContent || '')
        .split('\n')
        .map((s) => s.trim())
        .filter((s) => s.length >= 6 && !/^Hữu ích|^Phản hồi của Người Bán|^Báo cáo/i.test(s))
        .join(' ')
        .trim();

      if (!rawTxt || rawTxt.length < 4 || seen.has(rawTxt)) continue;
      seen.add(rawTxt);

      const varEl = el.querySelector('[class*="variation"], .XYk98l');
      const variant = varEl ? varEl.textContent.replace(/Phân loại hàng:\s*/i, '').trim() : '';
      const solidStars = el.querySelectorAll('.icon-rating-solid, svg[class*="star-solid"]').length;
      const rating = solidStars >= 1 && solidStars <= 5 ? solidStars : 5;
      const imgEl = el.querySelector('img[src*="susercontent"], img[src*="shopee"]');

      reviews.push({
        rating,
        variant,
        comment: rawTxt.slice(0, 600),
        review_image_url: imgEl ? imgEl.src : '',
      });
    }

    return {
      source: location.hostname || 'Trang web hiện tại',
      product_name: productName,
      ad_text: productName,
      shop_rating: shopRating,
      ad_image_url: document.querySelector('meta[property="og:image"]')?.content || '',
      reviews: reviews.slice(0, 40),
    };
  }

  async function getConfig() {
    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      return new Promise((resolve) => {
        chrome.storage.local.get(['backendUrl', 'liveApiUrl'], (res) => {
          resolve({
            backendUrl: (res.backendUrl || DEFAULT_BACKEND).replace(/\/+$/, ''),
            liveApiUrl: (res.liveApiUrl || '').trim(),
          });
        });
      });
    }
    return { backendUrl: DEFAULT_BACKEND, liveApiUrl: '' };
  }

  async function analyzeCurrentPage() {
    const extracted = extractPageData();
    if (!extracted.reviews.length) {
      return {
        ok: false,
        error:
          'Chưa tìm thấy bình luận nào trên màn hình hiện tại. Hãy cuộn xuống mục Đánh giá sản phẩm (để trình duyệt hiển thị bình luận) rồi bấm Kiểm định lại!',
        extracted,
      };
    }
    const cfg = await getConfig();
    const res = await fetch(`${cfg.backendUrl}/api/analyze-batch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        product_name: extracted.product_name,
        ad_text: extracted.ad_text,
        shop_rating: extracted.shop_rating,
        ad_image_url: extracted.ad_image_url,
        api_url: cfg.liveApiUrl || '',
        reviews: extracted.reviews,
      }),
    });
    const json = await res.json();
    if (!res.ok || !json.ok) {
      throw new Error(json.error || `HTTP ${res.status}`);
    }
    return { ok: true, backendUrl: cfg.backendUrl, extracted, ...json };
  }

  // ==================== FLOATING 1-CLICK BUTTON & DRAWER ON PAGE ====================
  const style = document.createElement('style');
  style.textContent = `
    #xai-ext-fab {
      position: fixed; right: 20px; bottom: 24px; z-index: 2147483640;
      background: linear-gradient(135deg, #1d4ed8, #dc2626); color: #fff;
      border: none; border-radius: 999px; padding: 12px 18px; font-family: 'Segoe UI', sans-serif;
      font-size: 13.5px; font-weight: 800; cursor: pointer;
      box-shadow: 0 10px 28px rgba(15, 23, 42, 0.3); display: flex; align-items: center; gap: 8px;
    }
    #xai-ext-fab:hover { transform: translateY(-1px); }
    #xai-ext-drawer {
      position: fixed; right: 20px; bottom: 78px; z-index: 2147483641;
      width: min(410px, calc(100vw - 32px)); max-height: 76vh; overflow-y: auto;
      background: #ffffff; color: #0f172a; border: 1.5px solid #cbd5e1; border-radius: 16px;
      box-shadow: 0 20px 50px rgba(15, 23, 42, 0.28); font-family: 'Segoe UI', sans-serif;
      padding: 16px; display: none;
    }
    #xai-ext-drawer.open { display: block; }
    .xai-d-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 10px; }
    .xai-d-score { display: grid; grid-template-columns: 1fr auto 1fr; gap: 8px; align-items: center; text-align: center; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 10px; margin: 10px 0; }
    .xai-d-tip { padding: 8px 10px; border-radius: 9px; font-size: 12.4px; margin-top: 7px; border: 1px solid #e2e8f0; background: #fff; }
    .xai-d-tip.bad { background: #fef2f2; border-color: #fecaca; }
    .xai-d-tip.warn { background: #fffbeb; border-color: #fde68a; }
    .xai-d-tip.ok { background: #f0fdf4; border-color: #bbf7d0; }
  `;
  document.head.appendChild(style);

  const fab = document.createElement('button');
  fab.id = 'xai-ext-fab';
  fab.innerHTML = '⚖️ Kiểm định độ tin cậy';

  const drawer = document.createElement('div');
  drawer.id = 'xai-ext-drawer';

  document.body.appendChild(fab);
  document.body.appendChild(drawer);

  function renderDrawerResult(res) {
    if (!res.ok) {
      drawer.innerHTML = `
        <div class="xai-d-head">
          <b>⚖️ Kiểm định Quảng cáo ↔ Thực tế</b>
          <button id="xai-ext-close" style="border:none;background:#f1f5f9;border-radius:6px;padding:4px 8px;cursor:pointer;font-weight:700">✖</button>
        </div>
        <div style="font-size:13px;color:#b45309;background:#fffbeb;padding:10px;border-radius:9px;border:1px solid #fde68a">${esc(res.error)}</div>
      `;
      drawer.querySelector('#xai-ext-close').onclick = () => drawer.classList.remove('open');
      return;
    }

    const rep = res.report;
    const col = rep.tier === 'bad' ? '#b91c1c' : rep.tier === 'warn' ? '#b45309' : '#15803d';
    const bg = rep.tier === 'bad' ? '#fee2e2' : rep.tier === 'warn' ? '#fef3c7' : '#dcfce7';

    drawer.innerHTML = `
      <div class="xai-d-head">
        <span style="font-size:13.5px;font-weight:800">⚖️ Trợ lý Kiểm định 1-Click</span>
        <button id="xai-ext-close" style="border:none;background:#f1f5f9;border-radius:6px;padding:4px 8px;cursor:pointer;font-weight:700">✖</button>
      </div>
      <div style="display:inline-block;background:${bg};color:${col};font-size:12px;font-weight:800;padding:4px 10px;border-radius:999px">${esc(rep.verdict_label)}</div>
      <div style="font-size:12.5px;font-weight:700;margin-top:6px;color:#1e293b">${esc(rep.product_name.slice(0, 88))}</div>

      <div class="xai-d-score">
        <div>
          <div style="font-size:10.5px;font-weight:700;color:#64748b">SAO TRÊN TRANG</div>
          <div style="font-size:22px;font-weight:900;color:#d97706">⭐ ${rep.shop_rating}</div>
        </div>
        <div style="font-weight:900;color:#94a3b8">↔</div>
        <div>
          <div style="font-size:10.5px;font-weight:700;color:#64748b">ĐỘ KHỚP QUẢNG CÁO</div>
          <div style="font-size:22px;font-weight:900;color:${col}">${rep.trust_score}/100</div>
        </div>
      </div>

      <div style="font-size:12.4px;color:#334155;background:#f8fafc;padding:9px;border-radius:9px;border-left:3px solid ${col}">
        ${esc(rep.summary)}
      </div>

      ${(rep.advices || [])
        .slice(0, 5)
        .map(
          (a) => `<div class="xai-d-tip ${a.level}"><b>${a.icon} ${esc(a.title)}</b><div style="color:#334155;margin-top:2px">${esc(a.detail)}</div></div>`
        )
        .join('')}

      <div style="margin-top:12px;display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:11.5px;color:#64748b">
        <span>Đã đọc ${rep.total} bình luận (${rep.spam_count} spam lọc)</span>
        <a href="${esc(res.backendUrl)}" target="_blank" style="color:#2563eb;font-weight:700;text-decoration:none">Mở XAI chi tiết →</a>
      </div>
    `;
    drawer.querySelector('#xai-ext-close').onclick = () => drawer.classList.remove('open');
  }

  fab.onclick = async () => {
    drawer.classList.add('open');
    drawer.innerHTML = '<div style="padding:18px;text-align:center;font-weight:700;color:#2563eb">⚡ Đang đọc bình luận trên trang & kiểm định...</div>';
    try {
      const res = await analyzeCurrentPage();
      renderDrawerResult(res);
    } catch (err) {
      renderDrawerResult({
        ok: false,
        error: `Không kết nối được máy chủ cục bộ (${err.message}). Hãy chắc chắn bạn đã chạy MO_WEB_DEMO_NHAT_QUAN_XAI.bat!`,
      });
    }
  };

  if (typeof chrome !== 'undefined' && chrome.runtime?.onMessage) {
    chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
      if (msg?.type === 'EXTRACT_AND_ANALYZE') {
        analyzeCurrentPage()
          .then((res) => {
            renderDrawerResult(res);
            drawer.classList.add('open');
            sendResponse(res);
          })
          .catch((err) => sendResponse({ ok: false, error: err.message }));
        return true;
      }
    });
  }
})();
