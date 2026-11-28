// ── Download page: QR code + install steps ─────────────────────────────

function qrTargetUrl() {
  return NIKATO_CONFIG.APP_DOWNLOAD_URL || new URL('download.html?source=qr', window.location.href).href;
}

function renderQr() {
  const box = document.getElementById('qrcode');
  const label = document.getElementById('qr-url');
  if (!box) return;

  const url = qrTargetUrl();
  if (typeof QRCode === 'undefined') {
    box.innerHTML = '<p class="text-danger small">QR library failed to load. Check your internet connection.</p>';
    return;
  }

  box.innerHTML = '';
  new QRCode(box, {
    text: url,
    width: 220,
    height: 220,
    colorDark: '#1A1A2E',
    colorLight: '#ffffff',
    correctLevel: QRCode.CorrectLevel.M,
  });
  if (label) label.textContent = url;
}

function renderSteps() {
  const list = document.getElementById('install-steps');
  if (!list) return;
  const steps = [
    { icon: 'bi-qr-code-scan', title: 'Scan the QR code', text: 'Point your phone camera at the code above. No app needed to scan — your browser opens the link.' },
    { icon: 'bi-download', title: 'Choose your app', text: 'Select Customer or Shopkeeper and complete the short consent form.' },
    { icon: 'bi-shield-check', title: 'Install the APK', text: 'Open the downloaded installer. Android may ask you to allow installs from your browser.' },
    { icon: 'bi-person-plus', title: 'Sign up & order', text: 'Open Nikato, verify your mobile number with OTP, set your location and start ordering from nearby stores.' },
  ];

  list.innerHTML = steps.map((s, i) => `
    <div class="col-md-6">
      <div class="card card-feature h-100 border-0 shadow-sm">
        <div class="card-body p-4 d-flex gap-3">
          <div class="step-icon">${i + 1}</div>
          <div>
            <h3 class="h6 fw-bold mb-1"><i class="bi ${s.icon} me-1 brand-text"></i>${s.title}</h3>
            <p class="small text-secondary mb-0">${s.text}</p>
          </div>
        </div>
      </div>
    </div>`).join('');
}

function getDeviceInfo() {
  return {
    platform: (navigator.userAgentData?.platform || navigator.platform || 'Unknown').slice(0, 100),
    language: (navigator.language || 'Unknown').slice(0, 35),
    screen: `${window.screen.width}x${window.screen.height}`,
  };
}

function setupDownloadForm() {
  const form = document.getElementById('downloadLeadForm');
  const modalElement = document.getElementById('downloadLeadModal');
  const status = document.getElementById('downloadLeadStatus');
  const submitButton = document.getElementById('downloadLeadSubmit');
  const roleField = document.getElementById('leadUserType');
  if (!form || !modalElement || !status || !submitButton || !roleField) return;

  const modal = new bootstrap.Modal(modalElement);
  document.querySelectorAll('[data-download-role]').forEach((button) => {
    button.addEventListener('click', () => {
      roleField.value = button.dataset.downloadRole;
      modal.show();
    });
  });

  if (new URLSearchParams(window.location.search).get('source') === 'qr') {
    modal.show();
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;

    submitButton.disabled = true;
    status.className = 'small mb-3 text-secondary';
    status.textContent = 'Submitting securely…';

    const formData = new FormData(form);
    const userType = formData.get('user_type');
    const apiBase = NIKATO_CONFIG.API_BASE.replace(/\/$/, '');
    try {
      const response = await fetch(`${apiBase}/app-download-leads`, {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.get('name'),
          email: formData.get('email'),
          phone: formData.get('phone'),
          user_type: userType,
          source: new URLSearchParams(window.location.search).get('source') === 'qr' ? 'qr' : 'website',
          consent: formData.get('consent') === 'on',
          device_info: getDeviceInfo(),
        }),
      });

      if (!response.ok) throw new Error('The details could not be submitted. Please try again.');

      const apkUrl = userType === 'shopkeeper'
        ? NIKATO_CONFIG.SHOPKEEPER_APK_URL
        : NIKATO_CONFIG.CUSTOMER_APK_URL;
      window.location.assign(apkUrl);
    } catch (error) {
      status.className = 'small mb-3 text-danger';
      status.textContent = error.message || 'The download could not be started. Please try again.';
      submitButton.disabled = false;
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  renderQr();
  renderSteps();
  setupDownloadForm();
});
