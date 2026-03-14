// Grabbing our HTML elements so JS can interact with them
const urlInput = document.getElementById('urlInput')
const scanBtn = document.getElementById('scanBtn')
const results = document.getElementById('results')
const resultsList = document.getElementById('resultsList')

// Listen for when the user clicks the scan button
scanBtn.addEventListener('click', function() {
    let url = urlInput.value.trim()

    // Check if user actually typed something
    if (url === '') {
        alert('Please enter a URL first!')
        return
    }

    // Check if url starts with http
    if (!url.startsWith('http')) {
        url = 'https://' + url
    }

    scanPage(url)
})


async function scanPage(url) {

    // Show loading state
    results.classList.remove('hidden')
    resultsList.innerHTML = '<p class="loading">⏳ Scanning page...</p>'

    // This is the proxy service that fetches the page for us
    const proxyUrl = 'https://api.allorigins.win/get?url=' + encodeURIComponent(url)

    try {
        const response = await fetch(proxyUrl)
        const data = await response.json()
        const html = data.contents

        analyzeHTML(html, url)

    } catch (error) {
        resultsList.innerHTML = '<p class="loading">❌ Could not fetch this page. Try another URL.</p>'
    }
}




function analyzeHTML(html, pageUrl) {

    // Convert the raw HTML string into something JS can scan
    const parser = new DOMParser()
    const doc = parser.parseFromString(html, 'text/html')

    // Get the main domain of the page being scanned
    const mainDomain = new URL(pageUrl).hostname

    // Find all links and buttons in the page
    const links = doc.querySelectorAll('a')
    const buttons = doc.querySelectorAll('button, input[type="button"], input[type="submit"]')

    // Keywords that suggest a download link
    const downloadKeywords = ['download', 'get', 'install', 'setup', 'free', 'click here']

    // Suspicious patterns
    const suspiciousKeywords = ['ad', 'sponsor', 'offer', 'deal', 'win', 'prize', 'claim']

    let found = []

    // Loop through all links
    links.forEach(function(link) {
        const text = link.innerText.toLowerCase()
        const href = link.getAttribute('href') || ''

        const hasDownloadWord = downloadKeywords.some(k => text.includes(k))
        const hasFileExtension = href.match(/\.(exe|zip|dmg|apk|pdf|rar|msi)/)

        if (hasDownloadWord || hasFileExtension) {

            let isSuspicious = false
            let reason = ''

            // Check 1: Does the link go to a different domain?
            try {
                const linkDomain = new URL(href, pageUrl).hostname
                if (linkDomain !== mainDomain) {
                    isSuspicious = true
                    reason = 'Links to external domain: ' + linkDomain
                }
            } catch(e) {}

            // Check 2: Does the text contain suspicious words?
            if (suspiciousKeywords.some(k => text.includes(k))) {
                isSuspicious = true
                reason = 'Contains suspicious keyword in text'
            }

            // Check 3: Does href contain ad-related patterns?
            if (href.includes('redirect') || href.includes('track') || href.includes('click')) {
                isSuspicious = true
                reason = 'URL contains redirect/tracking pattern'
            }

            found.push({
                text: link.innerText.trim() || 'No text',
                href: href,
                isSuspicious: isSuspicious,
                reason: reason
            })
        }
    })

    displayResults(found)
}


function displayResults(found) {

    if (found.length === 0) {
        resultsList.innerHTML = '<p class="loading">🔍 No download buttons found on this page.</p>'
        return
    }

    resultsList.innerHTML = ''

    found.forEach(function(item) {
        const div = document.createElement('div')
        div.classList.add('result-item')

        if (item.isSuspicious) {
            div.classList.add('suspicious')
            div.innerHTML = `
                <div class="result-label">⚠️ Suspicious Button</div>
                <div>Text: ${item.text}</div>
                <div class="result-url">URL: ${item.href}</div>
                <div class="result-url">Reason: ${item.reason}</div>
            `
        } else {
            div.classList.add('safe')
            div.innerHTML = `
                <div class="result-label">✅ Likely Genuine</div>
                <div>Text: ${item.text}</div>
                <div class="result-url">URL: ${item.href}</div>
            `
        }

        resultsList.appendChild(div)
    })
}
