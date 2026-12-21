// Lightweight read-only metadata extractor for supported product pages.
// Does not bypass CAPTCHAs, automate checkout, or read user credentials.
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === 'SHOPWELL_GET_PAGE_CONTEXT') {
    const titleEl =
      document.querySelector('#productTitle') ||
      document.querySelector('h1') ||
      document.querySelector('title')
    sendResponse({
      url: window.location.href,
      title: (titleEl?.textContent || document.title || '').trim(),
    })
  }
})
