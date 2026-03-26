import type { FastifyInstance } from 'fastify'

export async function uploadRoutes(app: FastifyInstance) {
  app.get('/upload', {
    schema: { hide: true },
  }, async (_request, reply) => {
    reply.type('text/html').send(HTML)
  })
}

const HTML = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>AtlasFit — Upload de Importação</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: #0f172a;
      color: #e2e8f0;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 2rem;
    }
    h1 { font-size: 1.5rem; margin-bottom: 0.25rem; color: #f8fafc; }
    .subtitle { color: #94a3b8; font-size: 0.875rem; margin-bottom: 2rem; }
    .container { width: 100%; max-width: 640px; }
    .drop-zone {
      border: 2px dashed #334155;
      border-radius: 12px;
      padding: 3rem 2rem;
      text-align: center;
      cursor: pointer;
      transition: all 0.2s;
      background: #1e293b;
    }
    .drop-zone:hover, .drop-zone.dragover {
      border-color: #3b82f6;
      background: #1e3a5f;
    }
    .drop-zone p { color: #94a3b8; margin-bottom: 1rem; }
    .drop-zone .hint { font-size: 0.75rem; color: #64748b; }
    .drop-zone .icon { font-size: 2.5rem; margin-bottom: 0.75rem; }
    input[type="file"] { display: none; }
    .btn {
      display: inline-block;
      padding: 0.5rem 1.25rem;
      background: #3b82f6;
      color: white;
      border: none;
      border-radius: 8px;
      cursor: pointer;
      font-size: 0.875rem;
      font-weight: 500;
      transition: background 0.2s;
    }
    .btn:hover { background: #2563eb; }
    .btn:disabled { background: #475569; cursor: not-allowed; }
    .result {
      margin-top: 1.5rem;
      padding: 1.25rem;
      border-radius: 10px;
      font-family: 'SF Mono', 'Fira Code', monospace;
      font-size: 0.8rem;
      white-space: pre-wrap;
      word-break: break-all;
      display: none;
      line-height: 1.6;
    }
    .result.success { background: #064e3b; border: 1px solid #065f46; color: #6ee7b7; display: block; }
    .result.error { background: #450a0a; border: 1px solid #7f1d1d; color: #fca5a5; display: block; }
    .result.info { background: #1e293b; border: 1px solid #334155; color: #93c5fd; display: block; }
    .status-box {
      margin-top: 1rem;
      padding: 1.25rem;
      border-radius: 10px;
      background: #1e293b;
      border: 1px solid #334155;
      display: none;
      font-size: 0.85rem;
    }
    .status-box.visible { display: block; }
    .status-row { display: flex; justify-content: space-between; padding: 0.3rem 0; }
    .status-label { color: #94a3b8; }
    .status-value { color: #f8fafc; font-weight: 500; }
    .status-value.completed { color: #6ee7b7; }
    .status-value.processing { color: #fbbf24; }
    .status-value.failed { color: #fca5a5; }
    .status-value.pending { color: #93c5fd; }
    .links {
      margin-top: 2rem;
      display: flex;
      gap: 1rem;
      flex-wrap: wrap;
    }
    .links a {
      color: #60a5fa;
      text-decoration: none;
      font-size: 0.85rem;
      padding: 0.4rem 0.75rem;
      border: 1px solid #334155;
      border-radius: 6px;
      transition: all 0.2s;
    }
    .links a:hover { background: #1e293b; border-color: #3b82f6; }
    .file-name {
      margin-top: 1rem;
      font-size: 0.85rem;
      color: #60a5fa;
      display: none;
    }
    .file-name.visible { display: block; }
    .loader {
      display: inline-block;
      width: 14px;
      height: 14px;
      border: 2px solid #475569;
      border-top-color: #3b82f6;
      border-radius: 50%;
      animation: spin 0.6s linear infinite;
      vertical-align: middle;
      margin-right: 0.5rem;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
  </style>
</head>
<body>
  <div class="container">
    <h1>AtlasFit API</h1>
    <p class="subtitle">Upload de arquivo para importacao</p>

    <div class="drop-zone" id="dropZone">
      <div class="icon">&#128196;</div>
      <p>Arraste um arquivo aqui ou clique para selecionar</p>
      <p class="hint">Formatos aceitos: .json, .csv (max 50MB)</p>
      <input type="file" id="fileInput" accept=".json,.csv">
    </div>

    <div class="file-name" id="fileName"></div>

    <div style="margin-top: 1rem; text-align: center;">
      <button class="btn" id="uploadBtn" disabled>Enviar arquivo</button>
    </div>

    <div class="result" id="result"></div>

    <div class="status-box" id="statusBox">
      <div class="status-row">
        <span class="status-label">Status</span>
        <span class="status-value" id="statusValue">—</span>
      </div>
      <div class="status-row">
        <span class="status-label">Total de registros</span>
        <span class="status-value" id="totalRecords">—</span>
      </div>
      <div class="status-row">
        <span class="status-label">Processados</span>
        <span class="status-value" id="processedRecords">—</span>
      </div>
      <div class="status-row">
        <span class="status-label">Erros</span>
        <span class="status-value" id="errorCount">—</span>
      </div>
      <div class="status-row" id="errorDetailsRow" style="display:none;">
        <span class="status-label">Detalhes</span>
        <span class="status-value" id="errorDetails" style="color:#fca5a5;font-size:0.75rem;max-width:400px;text-align:right;">—</span>
      </div>
    </div>

    <div class="links">
      <a href="/docs">Documentacao da API</a>
      <a href="/students?limit=20">Listar alunos</a>
      <a href="/health">Health check</a>
    </div>
  </div>

  <script>
    const dropZone = document.getElementById('dropZone');
    const fileInput = document.getElementById('fileInput');
    const uploadBtn = document.getElementById('uploadBtn');
    const resultDiv = document.getElementById('result');
    const fileNameDiv = document.getElementById('fileName');
    const statusBox = document.getElementById('statusBox');
    let selectedFile = null;

    dropZone.addEventListener('click', () => fileInput.click());
    dropZone.addEventListener('dragover', (e) => { e.preventDefault(); dropZone.classList.add('dragover'); });
    dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));
    dropZone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropZone.classList.remove('dragover');
      if (e.dataTransfer.files.length) selectFile(e.dataTransfer.files[0]);
    });
    fileInput.addEventListener('change', () => { if (fileInput.files.length) selectFile(fileInput.files[0]); });

    function selectFile(file) {
      const ext = file.name.split('.').pop().toLowerCase();
      if (ext !== 'json' && ext !== 'csv') {
        showResult('Formato nao suportado. Use .json ou .csv', 'error');
        return;
      }
      selectedFile = file;
      fileNameDiv.textContent = file.name + ' (' + (file.size / 1024).toFixed(1) + ' KB)';
      fileNameDiv.classList.add('visible');
      uploadBtn.disabled = false;
      resultDiv.className = 'result';
      statusBox.classList.remove('visible');
    }

    uploadBtn.addEventListener('click', async () => {
      if (!selectedFile) return;
      uploadBtn.disabled = true;
      uploadBtn.innerHTML = '<span class="loader"></span>Enviando...';
      resultDiv.className = 'result';
      statusBox.classList.remove('visible');

      const form = new FormData();
      form.append('file', selectedFile);

      try {
        const res = await fetch('/imports', { method: 'POST', body: form });
        const data = await res.json();

        if (res.status === 202) {
          showResult('Importacao iniciada!\\nImport ID: ' + data.importId, 'success');
          pollStatus(data.importId);
        } else if (res.status === 409) {
          showResult('Arquivo ja importado anteriormente.\\nImport ID: ' + data.importId, 'info');
          pollStatus(data.importId);
        } else {
          showResult('Erro: ' + (data.message || JSON.stringify(data)), 'error');
        }
      } catch (err) {
        showResult('Erro de conexao: ' + err.message, 'error');
      }

      uploadBtn.disabled = false;
      uploadBtn.textContent = 'Enviar arquivo';
    });

    function showResult(text, type) {
      resultDiv.textContent = text;
      resultDiv.className = 'result ' + type;
    }

    async function pollStatus(importId) {
      statusBox.classList.add('visible');
      const update = async () => {
        try {
          const res = await fetch('/imports/' + importId);
          const data = await res.json();
          const sv = document.getElementById('statusValue');
          sv.textContent = data.status;
          sv.className = 'status-value ' + data.status;
          document.getElementById('totalRecords').textContent = data.totalRecords;
          document.getElementById('processedRecords').textContent = data.processedRecords;
          document.getElementById('errorCount').textContent = data.errorCount;

          if (data.errorDetails) {
            document.getElementById('errorDetailsRow').style.display = 'flex';
            document.getElementById('errorDetails').textContent = data.errorDetails;
          } else {
            document.getElementById('errorDetailsRow').style.display = 'none';
          }

          if (data.status === 'pending' || data.status === 'processing') {
            setTimeout(update, 1000);
          }
        } catch (e) {}
      };
      update();
    }
  </script>
</body>
</html>`
