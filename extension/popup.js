const API_BASE = 'http://localhost:8000'
const WEB_BASE = 'http://localhost:5173'

let matchedSlug = null

function formatINR(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount)
}

async function initExtensionPopup() {
  const contentEl = document.getElementById('content')
  const marketplaceEl = document.getElementById('marketplace-tag')

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
    const tabUrl = tab?.url || ''
    const tabTitle = tab?.title || ''

    const resp = await fetch(`${API_BASE}/api/v1/extension/match`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: tabUrl, pageTitle: tabTitle }),
    })

    if (!resp.ok) throw new Error('API unavailable')
    const data = await resp.json()
    marketplaceEl.textContent = data.detectedMarketplace || 'Web Page'

    if (!data.matched || !data.summary || !data.product) {
      contentEl.innerHTML = `<p class="muted">${data.message}</p>
        <a class="cta" href="${WEB_BASE}/search" target="_blank" rel="noreferrer">Open ShopWell Search</a>`
      return
    }

    matchedSlug = data.summary.slug
    const imgSrc = data.summary.imageUrl.startsWith('http')
      ? data.summary.imageUrl
      : `${API_BASE}${data.summary.imageUrl}`

    const offerRows = data.product.onlineOffers
      .slice(0, 4)
      .map(
        (o) =>
          `<div class="offer-row"><span>${o.marketplaceName}</span><strong>${formatINR(o.totalPrice)}</strong></div>`,
      )
      .join('')

    contentEl.innerHTML = `
      <div class="product-card">
        <img src="${imgSrc}" alt="${data.summary.name}" />
        <div>
          <div class="product-title">${data.summary.name}</div>
          <div class="price-row">
            <span class="price">${formatINR(data.summary.lowestOnlinePrice)}</span>
            <span class="verdict">${data.summary.verdict.replace('_', ' ')}</span>
          </div>
        </div>
      </div>
      <div class="offers">${offerRows}</div>
      <a class="cta" href="${WEB_BASE}/products/${matchedSlug}" target="_blank" rel="noreferrer">
        View Full Price History &amp; Marketplaces
      </a>
    `
  } catch {
    marketplaceEl.textContent = 'Offline'
    contentEl.innerHTML =
      '<p class="muted">Could not reach ShopWell API at http://localhost:8000. Start FastAPI and retry.</p>'
  }
}

document.getElementById('copilot-form').addEventListener('submit', async (e) => {
  e.preventDefault()
  const inputEl = document.getElementById('copilot-input')
  const replyEl = document.getElementById('copilot-reply')
  const msg = inputEl.value.trim()
  if (!msg) return

  replyEl.classList.remove('hidden')
  replyEl.textContent = 'Thinking...'

  try {
    const resp = await fetch(`${API_BASE}/api/v1/copilot/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: msg, productSlug: matchedSlug }),
    })
    const data = await resp.json()
    replyEl.textContent = data.reply.replaceAll('**', '')
    inputEl.value = ''
  } catch {
    replyEl.textContent = 'Copilot requires FastAPI running on http://localhost:8000.'
  }
})

void initExtensionPopup()
