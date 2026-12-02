// ========================================
// main.js — Public site (index.html + post.html)
// ========================================
(() => {
  const state = {
    allPosts: [],
    site: null,
    filter: { q: "", category: "all" },
    page: 1
  };

  // ---------- Data loaders ----------
  async function loadSite() {
    try {
      const res = await fetch("data/site.json?v=" + Date.now(), { cache: "no-store" });
      if (!res.ok) throw new Error("not found");
      return await res.json();
    } catch {
      return SITE_INFO;
    }
  }

  async function loadPosts() {
    try {
      const res = await fetch("data/posts.json?v=" + Date.now(), { cache: "no-store" });
      if (!res.ok) throw new Error("not found");
      const data = await res.json();
      return Array.isArray(data) ? data : (data.posts || []);
    } catch (e) {
      console.error("Không load được posts.json:", e);
      return [];
    }
  }

  async function loadTournaments() {
    try {
      const res = await fetch("data/tournaments.json?v=" + Date.now(), { cache: "no-store" });
      if (!res.ok) throw new Error("not found");
      const data = await res.json();
      return Array.isArray(data) ? data : [];
    } catch (e) {
      console.error("Không load được tournaments.json:", e);
      return [];
    }
  }

  async function loadServers() {
    try {
      const res = await fetch("data/servers.json?v=" + Date.now(), { cache: "no-store" });
      if (!res.ok) throw new Error("not found");
      const data = await res.json();
      return Array.isArray(data) ? data : [];
    } catch (e) {
      console.error("Không load được servers.json:", e);
      return [];
    }
  }

  // ---------- Header ----------
  function renderHeader(site) {
    const el = document.getElementById("site-header");
    if (!el) return;
    const logoHtml = site.logo
      ? `<img src="${escapeHtml(site.logo)}" alt="logo">`
      : "🎮";
      
    el.innerHTML = `
      <div class="header-inner">
        <a href="index.html" class="brand">
          <span class="brand-logo">${logoHtml}</span>
          <span class="brand-name">${escapeHtml(site.name || "GameHub")}</span>
        </a>
        <nav class="header-nav" id="main-nav">
          <a href="index.html">Trang chủ</a>
          <a href="index.html#categories">Thể loại</a>
          <a href="servers.html">Máy Chủ Game</a>
          <a href="tournaments.html">Giải Đấu</a>
          <a href="nap-game.html">Nạp Game[BETA]</a>
          <a href="admin.html">Quản trị</a>
        </nav>
        <div class="search-box">
          <input type="search" id="search-input" placeholder="Tìm kiếm game, bài viết, tag..." />
        </div>
        <button class="menu-toggle" id="menu-toggle" aria-label="Menu">☰</button>
      </div>
    `;

    // XỬ LÝ BẬT/TẮT MENU TRÊN MOBILE VÀ ĐỔI ICON
    const toggle = document.getElementById("menu-toggle");
    const mainNav = document.getElementById("main-nav");
    if (toggle && mainNav) {
      toggle.addEventListener("click", () => {
        mainNav.classList.toggle("open");
        // Nếu menu đang mở thì hiện dấu X, đóng thì hiện lại 3 gạch
        toggle.textContent = mainNav.classList.contains("open") ? "✕" : "☰";
      });
    }

    const search = document.getElementById("search-input");
    if (search) {
      search.addEventListener("input", (e) => {
        state.filter.q = e.target.value.trim().toLowerCase();
        state.page = 1;
        applyFilters();
      });
    }
  }

  // ---------- Footer ----------
  function renderFooter(site) {
    const el = document.getElementById("site-footer");
    if (!el) return;
    el.innerHTML = `
      <div class="footer-inner">
        <div>
          <h4>${escapeHtml(site.name || "Nam Gaming")}</h4>
          <p>${escapeHtml(site.description || "")}</p>
        </div>
        <div>
          <h4>Liên kết</h4>
          <p><a href="index.html">Trang chủ</a></p>
          <p><a href="servers.html">Máy Chủ Game</a></p>
          <p><a href="tournaments.html">Giải Đấu</a></p>
          <p><a href="admin.html">Nam Panel</a></p>
          <p><a href="https://byvn.net/G5Y8">AboutMe!</a></p> 
          <p><a href="https://namgmvn.pages.dev/donate-me">Donate</a></p>
        </div>
        <div>
          <h4>Tuyên bố miễn trừ trách nhiệm</h4>
          <p>Website chỉ chia sẻ thông tin và liên kết. Mọi bản quyền game thuộc về nhà phát hành.</p>
        </div>
      </div>
      <div class="footer-bottom">
        © ${new Date().getFullYear()} ${escapeHtml(site.name || "NamGaming")}. All rights reserved.
      </div>
    `;
  }

  // ---------- Hero ----------
  function renderHero() {
    const heroEl = document.getElementById("hero");
    if (!heroEl) return;

    const featured = state.allPosts.find((p) => p.featured) || state.allPosts[0];
    if (!featured) {
      heroEl.innerHTML = "";
      return;
    }
    heroEl.innerHTML = `
      <a href="post.html?id=${encodeURIComponent(featured.slug || featured.id)}" class="hero-card">
        <div class="hero-bg" style="background-image:url('${escapeHtml(featured.thumbnail || "")}')"></div>
        <div class="hero-content">
          <span class="hero-badge">⭐ Nổi bật</span>
          <h2 class="hero-title">${escapeHtml(featured.title)}</h2>
          <p class="hero-excerpt">${escapeHtml(featured.excerpt || "")}</p>
          <div class="hero-meta">
            <span class="cat">${escapeHtml(featured.category || "")}</span>
            <span>${formatDate(featured.createdAt)}</span>
          </div>
          <button class="btn btn-primary">Xem ngay →</button>
        </div>
      </a>
    `;
  }

  // ---------- Filters ----------
  function renderFilters() {
    const el = document.getElementById("filters-bar");
    if (!el) return;
    const cats = ["all", ...new Set(state.allPosts.map((p) => p.category).filter(Boolean))];
    el.innerHTML = cats
      .map(
        (c) => `
      <button class="cat-filter ${state.filter.category === c ? "active" : ""}"
              data-cat="${escapeHtml(c)}">
        ${c === "all" ? "Tất cả" : escapeHtml(c)}
      </button>`
      )
      .join("");

    el.querySelectorAll(".cat-filter").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.filter.category = btn.dataset.cat;
        state.page = 1;
        el.querySelectorAll(".cat-filter").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        applyFilters();
      });
    });
  }

  // ---------- Apply filters ----------
  function applyFilters() {
    const { q, category } = state.filter;
    const filtered = state.allPosts.filter((p) => {
      if (category !== "all" && p.category !== category) return false;
      if (!q) return true;
      const hay = [
        p.title,
        p.excerpt,
        (p.tags || []).join(" "),
        p.category
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
    renderGrid(filtered);
  }

  // ---------- Grid ----------
  function renderGrid(posts) {
    const grid = document.getElementById("posts-grid");
    const moreWrap = document.getElementById("load-more-wrap");
    if (!grid) return;

    const shown = posts.slice(0, state.page * POSTS_PER_PAGE);
    if (posts.length === 0) {
      grid.innerHTML = `<div class="empty" style="grid-column:1/-1">Mệt quá, không tìm thấy bài viết phù hợp </div>`;
      if (moreWrap) moreWrap.innerHTML = "";
      return;
    }

    grid.innerHTML = shown
      .map(
        (p) => `
      <a href="post.html?id=${encodeURIComponent(p.slug || p.id)}" class="post-card">
        <div class="post-thumb">
          <img src="${escapeHtml(p.thumbnail || "")}" alt="${escapeHtml(p.title)}" loading="lazy" />
          <span class="post-cat">${escapeHtml(p.category || "")}</span>
        </div>
        <div class="post-body">
          <h3 class="post-title">${escapeHtml(p.title)}</h3>
          <p class="post-excerpt">${escapeHtml(p.excerpt || "")}</p>
          <span class="post-date">${formatDate(p.createdAt)}</span>
        </div>
      </a>`
      )
      .join("");

    if (moreWrap) {
      if (shown.length < posts.length) {
        moreWrap.innerHTML = `<button class="btn btn-ghost" id="btn-load-more">Tải thêm (${posts.length - shown.length})</button>`;
        document.getElementById("btn-load-more").addEventListener("click", () => {
          state.page++;
          renderGrid(posts);
        });
      } else {
        moreWrap.innerHTML = "";
      }
    }
  }

  // ---------- Sidebar ----------
  function renderSidebar() {
    const el = document.getElementById("sidebar");
    if (!el) return;

    const recent = [...state.allPosts]
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 5);

    const catCounts = {};
    state.allPosts.forEach((p) => {
      if (p.category) catCounts[p.category] = (catCounts[p.category] || 0) + 1;
    });

    const tagCounts = {};
    state.allPosts.forEach((p) =>
      (p.tags || []).forEach((t) => {
        tagCounts[t] = (tagCounts[t] || 0) + 1;
      })
    );
    const tags = Object.entries(tagCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 20);

    el.innerHTML = `
      <div class="widget">
        <h3>🔥 Bài Viết Mới</h3>
        <ul class="widget-list">
          ${recent
            .map(
              (p) => `
            <li>
              <a href="post.html?id=${encodeURIComponent(p.slug || p.id)}">
                <img class="mini-thumb" src="${escapeHtml(p.thumbnail || "")}" alt="">
                <div>
                  <div class="mini-title">${escapeHtml(p.title)}</div>
                  <div class="mini-date">${formatDate(p.createdAt)}</div>
                </div>
              </a>
            </li>`
            )
            .join("")}
        </ul>
      </div>
      <div class="widget" id="categories">
        <h3>📂 Thể Loại</h3>
        <ul class="cat-list">
          ${Object.entries(catCounts)
            .map(
              ([c, n]) => `
            <li data-cat="${escapeHtml(c)}">
              <span>${escapeHtml(c)}</span>
              <span class="count">${n}</span>
            </li>`
            )
            .join("")}
        </ul>
      </div>
      <div class="widget">
        <h3>🏷️ Thẻ Phân Loại</h3>
        <div class="tag-cloud">
          ${tags
            .map(
              ([t, n]) =>
                `<a class="tag-chip" href="#" data-tag="${escapeHtml(t)}">#${escapeHtml(t)} (${n})</a>`
            )
            .join("")}
        </div>
      </div>
    `;

    el.querySelectorAll(".cat-list li").forEach((li) => {
      li.addEventListener("click", () => {
        state.filter.category = li.dataset.cat;
        state.page = 1;
        const fbtns = document.querySelectorAll(".cat-filter");
        fbtns.forEach((b) => b.classList.toggle("active", b.dataset.cat === li.dataset.cat));
        applyFilters();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    });

    el.querySelectorAll(".tag-chip").forEach((chip) => {
      chip.addEventListener("click", (e) => {
        e.preventDefault();
        const tag = chip.dataset.tag;
        const search = document.getElementById("search-input");
        if (search) {
          search.value = tag;
          state.filter.q = tag.toLowerCase();
          state.page = 1;
          applyFilters();
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      });
    });
  }

  // ---------- Post detail ----------
  function renderPostDetail(post) {
    const el = document.getElementById("post-detail");
    if (!el) return;
    el.innerHTML = `
      <div class="breadcrumb">
        <a href="index.html">Trang chủ</a> / <span>${escapeHtml(post.category || "")}</span>
      </div>
      <h1>${escapeHtml(post.title)}</h1>
      <div class="meta">
        <span class="cat">${escapeHtml(post.category || "")}</span>
        <span>📅 ${formatDate(post.createdAt)}</span>
      </div>
      ${post.thumbnail ? `<div class="post-cover"><img src="${escapeHtml(post.thumbnail)}" alt=""></div>` : ""}
      <div class="post-content">${post.content || ""}</div>
      ${(post.tags || []).length
        ? `<div class="post-tags">${post.tags
            .map((t) => `<span class="tag-chip">#${escapeHtml(t)}</span>`)
            .join("")}</div>`
        : ""}
      ${post.downloadUrl
        ? `<div class="download-cta">
             <p>Suy nghĩ kĩ chưa ?, Tải game nhá :)</p>
             <a class="btn btn-primary" href="${escapeHtml(post.downloadUrl)}" target="_blank" rel="noopener">
               ⬇ Tải game
             </a>
           </div>`
        : ""}
    `;
  }

  function renderRelated(post) {
    const el = document.getElementById("related-posts");
    if (!el) return;
    const related = state.allPosts
      .filter(
        (p) =>
          p.id !== post.id &&
          (p.category === post.category ||
            (p.tags || []).some((t) => (post.tags || []).includes(t)))
      )
      .slice(0, 4);

    if (related.length === 0) {
      el.innerHTML = "";
      return;
    }
    el.innerHTML = `
      <h2>Bài Viết Liên Quan</h2>
      <div class="related-grid">
        ${related
          .map(
            (p) => `
          <a href="post.html?id=${encodeURIComponent(p.slug || p.id)}" class="post-card">
            <div class="post-thumb">
              <img src="${escapeHtml(p.thumbnail || "")}" alt="" loading="lazy">
              <span class="post-cat">${escapeHtml(p.category || "")}</span>
            </div>
            <div class="post-body">
              <h3 class="post-title">${escapeHtml(p.title)}</h3>
              <span class="post-date">${formatDate(p.createdAt)}</span>
            </div>
          </a>`
          )
          .join("")}
      </div>
    `;
  }

  function updateSEO(post, site) {
    document.title = `${post.title} — ${site.name || "GameHub"}`;
    const setMeta = (sel, attr, val) => {
      const el = document.querySelector(sel);
      if (el) el.setAttribute(attr, val);
    };
    setMeta('meta[name="description"]', "content", post.excerpt || "");
    setMeta("#og-title", "content", post.title);
    setMeta("#og-desc", "content", post.excerpt || "");
    setMeta("#og-image", "content", post.thumbnail || "");
  }

  function showPostError(msg) {
    const el = document.getElementById("post-detail");
    if (!el) return;
    el.innerHTML = `<div class="empty">${escapeHtml(msg)}<br><br><a class="btn btn-primary" href="index.html">← Về trang chủ</a></div>`;
  }

  // ---------- Chat AI Logic ----------
  let chatHistory = [];
  let WORKER_AI_URL = "https://ai.vuhoangannam345.workers.dev/"; 

  async function initAIChat() {
    const chatToggle = document.getElementById('ai-chat-toggle');
    const chatWindow = document.getElementById('ai-chat-window');
    const chatClose = document.getElementById('ai-chat-close');
    const chatInput = document.getElementById('ai-chat-input');
    const chatSend = document.getElementById('ai-chat-send');
    const chatMessages = document.getElementById('ai-chat-messages');

    if (!chatToggle) return;

    try {
      const res = await fetch("data/huanluyen.json?v=" + Date.now());
      if (res.ok) {
        const config = await res.json();
        if (config.worker_url) WORKER_AI_URL = config.worker_url;
        const sys = config.system_prompt || "Bạn là trợ lý ảo của Nam Gaming.";
        const kb = config.knowledge_base ? `\n\nDữ liệu của bạn:\n${config.knowledge_base}` : "";
        chatHistory.push({ role: "system", content: sys + kb });
      } else {
        chatHistory.push({ role: "system", content: "Bạn là trợ lý ảo của Nam Gaming - web chia sẻ game miễn phí. Hãy trả lời ngắn gọn, thân thiện, xưng 'mình', gọi người dùng là 'bạn'." });
      }
    } catch (e) {
      chatHistory.push({ role: "system", content: "Bạn là trợ lý ảo của Nam Gaming - web chia sẻ game miễn phí. Hãy trả lời ngắn gọn, thân thiện, xưng 'mình', gọi người dùng là 'bạn'." });
    }

    chatToggle.addEventListener('click', () => chatWindow.classList.add('open'));
    chatClose.addEventListener('click', () => chatWindow.classList.remove('open'));

    function addMessage(text, sender) {
      const msgDiv = document.createElement('div');
      msgDiv.className = `ai-message ${sender}`;
      msgDiv.textContent = text;
      chatMessages.appendChild(msgDiv);
      chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    async function sendToAI() {
      const userText = chatInput.value.trim();
      if (!userText) return;

      addMessage(userText, 'user');
      chatInput.value = '';
      chatHistory.push({ role: "user", content: userText });

      const loadingDiv = document.createElement('div');
      loadingDiv.className = 'ai-message ai';
      loadingDiv.textContent = '...';
      chatMessages.appendChild(loadingDiv);
      chatMessages.scrollTop = chatMessages.scrollHeight;

      try {
        const response = await fetch(WORKER_AI_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: chatHistory })
        });

        const data = await response.json();
        chatMessages.removeChild(loadingDiv);

        if (data.choices && data.choices.length > 0) {
          const aiReply = data.choices[0].message.content;
          addMessage(aiReply, 'ai');
          chatHistory.push({ role: "assistant", content: aiReply });
        } else {
          addMessage("Xin lỗi, mình đang gặp lỗi. Thử lại sau nhé!", 'ai');
        }
      } catch (error) {
        console.error(error);
        chatMessages.removeChild(loadingDiv);
        addMessage("Lỗi kết nối máy chủ AI.", 'ai');
      }
    }

    chatSend.addEventListener('click', sendToAI);
    chatInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') sendToAI(); });
  }

  // ---------- Init Trang Máy Chủ Game ----------
  async function initServers() {
    state.site = await loadSite();
    const servers = await loadServers();
    
    renderHeader(state.site);
    renderFooter(state.site);
    
    const grid = document.getElementById("servers-grid");
    if (!grid) return;

    if (servers.length === 0) {
      grid.innerHTML = "<div class='empty' style='grid-column:1/-1; text-align:center; padding: 3rem;'>Hiện tại chưa có server nào. Hãy quay lại sau nhé!</div>";
      initAIChat();
      return;
    }

    grid.innerHTML = servers.map(s => {
      let statusBadge = s.status === "online" 
        ? '<span class="badge" style="background: rgba(0, 255, 0, 0.1); color: #00ff00; border: 1px solid #00ff00; padding: 2px 8px; border-radius: 4px;">Online</span>' 
        : '<span class="badge" style="background: rgba(255, 0, 85, 0.1); color: #ff0055; border: 1px solid #ff0055; padding: 2px 8px; border-radius: 4px;">Offline</span>';
        
      return `
        <div class="post-card" style="cursor: default;">
          <div class="post-thumb">
            <img src="${escapeHtml(s.banner || 'https://i.postimg.cc/Dw7jST9s/2aa9b0ff-4e2b-488c-bb0e-e2fb800cecc8.png')}" alt="${escapeHtml(s.name)}" loading="lazy" />
            <span class="post-cat" style="background: var(--primary-2); color: #fff;">${escapeHtml(s.game || "Server")}</span>
          </div>
          <div class="post-body">
            <h3 class="post-title" style="color: var(--primary); margin-bottom: 0.5rem;">${escapeHtml(s.name)}</h3>
            
            <div class="tournament-info-row">
              <span>Trạng thái:</span>
              <div>${statusBadge}</div>
            </div>
            
            <div class="tournament-info-row">
              <span>IP:</span>
              <span style="font-family: monospace; color: var(--accent); font-size: 0.95rem;">${escapeHtml(s.ip)}</span>
            </div>

            <div class="tournament-info-row">
              <span>Người chơi:</span>
              <span>${escapeHtml(s.players || "0/0")}</span>
            </div>

            <div class="tournament-info-row" style="margin-bottom: 1.5rem;">
              <span>Phiên bản:</span>
              <span>${escapeHtml(s.version || "N/A")}</span>
            </div>

            ${s.joinUrl 
              ? `<a href="${escapeHtml(s.joinUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary" style="width: 100%; text-align: center; margin-top: auto; display: block; line-height: 2;">THAM GIA NGAY</a>` 
              : '<button class="btn btn-ghost" style="width: 100%; margin-top: auto;" disabled>Server Offline</button>'}
          </div>
        </div>
      `}).join("");
    
    initAIChat();
  }

  // ---------- Init Trang Giải Đấu ----------
  async function initTournaments() {
    state.site = await loadSite();
    const tournaments = await loadTournaments();
    
    renderHeader(state.site);
    renderFooter(state.site);
    
    const grid = document.getElementById("tournaments-grid");
    if (!grid) return;

    if (tournaments.length === 0) {
      grid.innerHTML = "<div class='empty' style='grid-column:1/-1; text-align:center; padding: 3rem;'>Hiện tại chưa có giải đấu nào. Hãy quay lại sau nhé!</div>";
      initAIChat();
      return;
    }

    const statusMap = {
      upcoming: '<span class="badge-upcoming">Sắp diễn ra</span>',
      ongoing: '<span class="badge-ongoing">Đang diễn ra</span>',
      finished: '<span class="badge-finished">Đã kết thúc</span>'
    };

    grid.innerHTML = tournaments.map(t => {
      let regUrl = t.registerUrl || "";
      if (regUrl && !regUrl.startsWith("http")) regUrl = "https://" + regUrl;

      return `
      <div class="post-card" style="cursor: pointer;" onclick="window.location.href='tournament.html?id=${encodeURIComponent(t.id)}'">
        <div class="post-thumb">
          <img src="${escapeHtml(t.banner || 'https://i.postimg.cc/Dw7jST9s/2aa9b0ff-4e2b-488c-bb0e-e2fb800cecc8.png')}" alt="${escapeHtml(t.title)}" loading="lazy" />
          <span class="post-cat" style="background: var(--accent); color: #fff;">${escapeHtml(t.game || "Giải đấu")}</span>
        </div>
        <div class="post-body">
          <h3 class="post-title" style="color: var(--primary); margin-bottom: 0.5rem;">${escapeHtml(t.title)}</h3>
          
          <div class="tournament-info-row">
            <span>Trạng thái:</span>
            <div>${statusMap[t.status] || t.status}</div>
          </div>
          
          <div class="tournament-info-row">
            <span>Giải thưởng:</span>
            <span class="tournament-prize">${escapeHtml(t.prize || "Đang cập nhật")}</span>
          </div>

          <div class="tournament-info-row" style="margin-bottom: 1.5rem;">
            <span>Thời gian:</span>
            <span>${formatDate(t.startDate)} - ${formatDate(t.endDate)}</span>
          </div>

          ${regUrl 
            ? `<a href="${regUrl}" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation();" class="btn btn-primary" style="width: 100%; text-align: center; margin-top: auto; display: block; line-height: 2;">ĐĂNG KÝ NGAY</a>` 
            : '<button class="btn btn-ghost" style="width: 100%; margin-top: auto;" disabled>Đã đóng đăng ký</button>'}
        </div>
      </div>
    `}).join("");
    
    initAIChat();
  }

  // ---------- Init Chi Tiết Giải Đấu ----------
  async function initTournamentDetail() {
    state.site = await loadSite();
    const tournaments = await loadTournaments();
    renderHeader(state.site);
    renderFooter(state.site);

    const params = new URLSearchParams(location.search);
    const id = params.get("id");
    const el = document.getElementById("tournament-detail");
    
    if (!id || !el) {
      if(el) el.innerHTML = "<div class='empty'>Không tìm thấy giải đấu.</div>";
      initAIChat();
      return;
    }

    const t = tournaments.find(x => x.id === id);
    if (!t) {
      el.innerHTML = "<div class='empty'>Giải đấu không tồn tại hoặc đã bị xóa. <br><br><a href='tournaments.html' class='btn btn-primary'>← Về trang Giải Đấu</a></div>";
      initAIChat();
      return;
    }

    const statusMap = {
      upcoming: '<span class="badge-upcoming">Sắp diễn ra</span>',
      ongoing: '<span class="badge-ongoing">Đang diễn ra</span>',
      finished: '<span class="badge-finished">Đã kết thúc</span>'
    };

    let regUrl = t.registerUrl || "";
    if (regUrl && !regUrl.startsWith("http")) regUrl = "https://" + regUrl;

    el.innerHTML = `
      <div class="breadcrumb">
        <a href="index.html">Trang chủ</a> / <a href="tournaments.html">Giải Đấu</a> / <span>${escapeHtml(t.title)}</span>
      </div>
      <h1 style="color: var(--primary); text-shadow: var(--glow);">${escapeHtml(t.title)}</h1>
      
      <div style="display: flex; gap: 10px; flex-wrap: wrap; margin-bottom: 1.5rem;">
        ${statusMap[t.status] || t.status}
        <span class="badge" style="background: rgba(0, 240, 255, 0.1); color: #00f0ff; border: 1px solid #00f0ff;">${escapeHtml(t.game || "")}</span>
      </div>

      ${t.banner ? `<div class="post-cover"><img src="${escapeHtml(t.banner)}" alt=""></div>` : ""}

      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-bottom: 2rem; background: var(--surface); padding: 1.5rem; border-radius: var(--radius); border: 1px solid var(--border);">
        <div><strong style="color: var(--text-dim);">Thể thức:</strong> <br>${escapeHtml(t.format || "Đang cập nhật")}</div>
        <div><strong style="color: var(--text-dim);">Giải thưởng:</strong> <br><span class="tournament-prize">${escapeHtml(t.prize || "Đang cập nhật")}</span></div>
        <div><strong style="color: var(--text-dim);">Bắt đầu:</strong> <br>${formatDate(t.startDate)}</div>
        <div><strong style="color: var(--text-dim);">Kết thúc:</strong> <br>${formatDate(t.endDate)}</div>
      </div>

      ${t.content ? `<div class="post-content">${t.content}</div>` : ""}

      <div style="text-align: center; margin-top: 3rem; margin-bottom: 2rem;">
        ${regUrl 
          ? `<a href="${regUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-primary" style="padding: 1rem 3rem; font-size: 1.2rem;">ĐĂNG KÝ THAM GIA</a>` 
          : '<button class="btn btn-ghost" style="padding: 1rem 3rem; font-size: 1.2rem;" disabled>Đã đóng đăng ký</button>'}
      </div>
    `;
    
    document.title = `${t.title} - Giải Đấu - Nam Gaming`;
    initAIChat();
  }

  // ---------- Init Trang Chủ ----------
  async function initHome() {
    state.site = await loadSite();
    const posts = await loadPosts();
    
    state.allPosts = posts.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    renderHeader(state.site);
    renderFooter(state.site);
    renderHero();
    renderFilters();
    applyFilters();
    renderSidebar();
    initAIChat();
  }

  // ---------- Init Trang Đọc Bài ----------
  async function initPost() {
    state.site = await loadSite();
    const posts = await loadPosts();
    
    state.allPosts = posts.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    renderHeader(state.site);
    renderFooter(state.site);

    const params = new URLSearchParams(location.search);
    const id = params.get("id");
    if (!id) {
      showPostError("Không tìm thấy bài viết.");
      return;
    }
    const post = state.allPosts.find((p) => p.slug === id || p.id === id);
    if (!post) {
      showPostError("Bài viết không tồn tại hoặc đã bị xóa.");
      return;
    }

    renderPostDetail(post);
    renderRelated(post);
    renderSidebar();
    updateSEO(post, state.site);
    initAIChat();
  }

  // ---------- Router ----------
  document.addEventListener("DOMContentLoaded", () => {
    const page = document.body.dataset.page;
    if (page === "home") initHome();
    else if (page === "post") initPost();
    else if (page === "servers") initServers(); 
    else if (page === "tournaments") initTournaments();
    else if (page === "tournament") initTournamentDetail();
  });
})();
