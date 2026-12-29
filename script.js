(() => {
  const FALLBACK_FILES = {
    "hello.html": {
      content:
        '<html>\n <body>\n  <p>Hello HTML X</p>\n  <p>Enhanced remotely with VS Code "remote repo!"</p>\n </body>\n</html>\n',
      bytes: 109,
      previewable: true,
    },
    "README.md": {
      content:
        "!! Whatever\nThis will be an addition made remotely with VS Code remote repo feature...\nWithout local CLONING...",
      bytes: 111,
      previewable: false,
    },
    "hi.txt": {
      content: "Hello world TXT\n",
      bytes: 16,
      previewable: false,
    },
  };

  const SANDBOX_PRESETS = {
    hello: `<!doctype html>
<html>
  <body style="font-family: system-ui, sans-serif; padding: 24px; color: #181715;">
    <h2 style="margin-top: 0;">Hello HTML X</h2>
    <p>Enhanced remotely with VS Code &ldquo;remote repo!&rdquo;</p>
    <p style="color: #b84a27; font-weight: 600;">Now live on GitHub Pages.</p>
  </body>
</html>`,
    card: `<!doctype html>
<html>
  <body style="margin: 0; min-height: 220px; display: grid; place-items: center; background: #f6f3ee; font-family: system-ui, sans-serif;">
    <div style="background: #fff; border: 1px solid #e1dad0; border-radius: 12px; padding: 20px 24px; max-width: 280px;">
      <div style="font-size: 12px; text-transform: uppercase; letter-spacing: 0.08em; color: #b84a27; font-weight: 600;">Sandbox</div>
      <h3 style="margin: 6px 0 8px; color: #181715;">Zero build tools</h3>
      <p style="margin: 0; color: #5c574f; font-size: 14px; line-height: 1.5;">Just edit the markup on the left and watch this card update.</p>
    </div>
  </body>
</html>`,
    notes: `<!doctype html>
<html>
  <body style="font-family: system-ui, sans-serif; padding: 24px; color: #181715;">
    <h3 style="margin-top: 0;">Quick test checklist</h3>
    <ul style="line-height: 1.9; color: #3f3b35;">
      <li>Repo initialized locally (Sep 2025)</li>
      <li>Edited via VS Code remote repo (Mar 2026)</li>
      <li>Published to GitHub Pages (Dec 2026)</li>
    </ul>
  </body>
</html>`,
  };

  // Theme toggle
  const themeToggle = document.getElementById("theme-toggle");
  themeToggle.addEventListener("click", () => {
    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    if (isDark) {
      document.documentElement.removeAttribute("data-theme");
      localStorage.setItem("theme", "light");
    } else {
      document.documentElement.setAttribute("data-theme", "dark");
      localStorage.setItem("theme", "dark");
    }
  });

  // File explorer
  const tabs = Array.from(document.querySelectorAll(".file-tab"));
  const panel = document.getElementById("explorer-panel");
  const codeEl = document.getElementById("file-code");
  const previewEl = document.getElementById("file-preview");
  const previewBtn = document.getElementById("toggle-preview");
  const copyBtn = document.getElementById("copy-file");
  const metaEl = document.getElementById("file-meta");
  const rawLink = document.getElementById("file-raw-link");

  const fileCache = new Map();
  let activeFile = "hello.html";
  let previewMode = false;

  async function loadFile(name) {
    if (fileCache.has(name)) {
      return fileCache.get(name);
    }
    const fallback = FALLBACK_FILES[name];
    try {
      const response = await fetch(name);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const text = await response.text();
      const entry = {
        content: text,
        bytes: new Blob([text]).size,
        previewable: fallback.previewable,
      };
      fileCache.set(name, entry);
      return entry;
    } catch {
      fileCache.set(name, fallback);
      return fallback;
    }
  }

  function renderFileView(name, entry) {
    codeEl.textContent = entry.content;
    metaEl.textContent = `${name} · ${entry.bytes} bytes`;
    rawLink.href = name;
    rawLink.textContent = `Open ${name} →`;

    previewBtn.hidden = !entry.previewable;
    if (!entry.previewable) {
      previewMode = false;
    }
    previewBtn.setAttribute("aria-pressed", String(previewMode));
    previewBtn.textContent = previewMode ? "Source" : "Preview";

    if (previewMode && entry.previewable) {
      codeEl.hidden = true;
      previewEl.hidden = false;
      previewEl.srcdoc = entry.content;
    } else {
      codeEl.hidden = false;
      previewEl.hidden = true;
    }
  }

  async function selectFile(name) {
    activeFile = name;
    tabs.forEach((tab) => {
      const selected = tab.dataset.file === name;
      tab.setAttribute("aria-selected", String(selected));
      if (selected) {
        panel.setAttribute("aria-labelledby", tab.id);
      }
    });
    const entry = await loadFile(name);
    if (activeFile === name) {
      renderFileView(name, entry);
    }
  }

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      previewMode = false;
      selectFile(tab.dataset.file);
    });
  });

  previewBtn.addEventListener("click", async () => {
    previewMode = !previewMode;
    const entry = await loadFile(activeFile);
    renderFileView(activeFile, entry);
  });

  let copyTimeout;
  copyBtn.addEventListener("click", async () => {
    const entry = await loadFile(activeFile);
    try {
      await navigator.clipboard.writeText(entry.content);
      copyBtn.textContent = "Copied";
      copyBtn.classList.add("copied");
      clearTimeout(copyTimeout);
      copyTimeout = setTimeout(() => {
        copyBtn.textContent = "Copy";
        copyBtn.classList.remove("copied");
      }, 1500);
    } catch {
      copyBtn.textContent = "Select & copy";
      clearTimeout(copyTimeout);
      copyTimeout = setTimeout(() => {
        copyBtn.textContent = "Copy";
      }, 1500);
    }
  });

  // Live HTML playground
  const editor = document.getElementById("sandbox-editor");
  const output = document.getElementById("sandbox-output");
  const presetBtns = Array.from(document.querySelectorAll(".preset-btn"));
  const resetBtn = document.getElementById("reset-sandbox");

  let activePreset = "hello";
  let renderTimer;

  function applyPreset(name) {
    activePreset = name;
    presetBtns.forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.preset === name);
    });
    editor.value = SANDBOX_PRESETS[name];
    output.srcdoc = editor.value;
  }

  presetBtns.forEach((btn) => {
    btn.addEventListener("click", () => applyPreset(btn.dataset.preset));
  });

  resetBtn.addEventListener("click", () => applyPreset(activePreset));

  editor.addEventListener("input", () => {
    clearTimeout(renderTimer);
    renderTimer = setTimeout(() => {
      output.srcdoc = editor.value;
    }, 120);
  });

  // Initialize
  selectFile("hello.html");
  applyPreset("hello");
})();
