document.addEventListener('DOMContentLoaded', () => {
    const subdomainForm = document.getElementById('subdomainForm');
    const domainInput = document.getElementById('domain');
    const resultsDiv = document.getElementById('results');

    subdomainForm.addEventListener('submit', function(event) {
        event.preventDefault(); 
        const userDomain = domainInput.value.trim();

        if (userDomain) {
            // Display search message
            resultsDiv.innerHTML = '<li>Searching for subdomains...</li>';
            checkSubdomains(userDomain);
        } else {
            resultsDiv.innerHTML = '<li>Please enter a valid domain.</li>';
        }
    });

    async function checkSubdomains(userDomain) {
        let subdomainsList = [];
        // The search message remains until JSON fetching is complete.
        
        // 1. Fetch the list of subdomains from sub.json
        try {
            const response = await fetch('./domain/sub.json');
            
            if (!response.ok) {
                throw new Error(`Error: ${response.status} ${response.statusText}`);
            }

            const data = await response.json();
            if (Array.isArray(data)) {
                subdomainsList = data;
            } else {
                resultsDiv.innerHTML = '<li>The JSON file format is invalid (expected an array).</li>';
                return;
            }

        } catch (error) {
            console.error('Error fetching sub.json:', error);
            resultsDiv.innerHTML = `<li>Error: ${error.message}. Please verify the file path.</li>`;
            return;
        }

        resultsDiv.innerHTML = `<li>Checking **${subdomainsList.length}** subdomains in parallel...</li>`;
        
        // 2. Create an array of all fetch Promises
        const fetchPromises = subdomainsList.map(sub => {
            const fullUrl = `https://${sub}.${userDomain}`;
            
            // Return a Promise for each request
            // We use .catch() to ensure Promise.all() doesn't fail on network errors
            return fetch(fullUrl, { method: 'HEAD' })
                .then(response => ({
                    url: fullUrl,
                    status: response.status,
                    ok: response.ok,
                    success: response.status >= 200 && response.status < 300 // Check for 2xx status codes
                }))
                .catch(networkError => ({
                    url: fullUrl,
                    status: 0, // Indicates a network or DNS error
                    success: false,
                    error: networkError.message
                }));
        });

        // 3. Execute all requests concurrently (in parallel)
        const results = await Promise.all(fetchPromises);
        
        // 4. Display the results after all requests are complete
        resultsDiv.innerHTML = ''; // Clear the "Checking..." message

        let foundCount = 0;
        let resultListHtml = '';

        results.forEach(result => {
            // Only display successful subdomains (Status 200/2xx)
            if (result.success) {
                resultListHtml += `<li>✅ ${result.url} - Status: ${result.status}</li>`;
                foundCount++;
            }
        });
        
        if (foundCount === 0) {
            resultsDiv.innerHTML = '<li>No successful subdomains (200/2xx) found.</li>';
        } else {
            // Add the final title and results to the DOM
            resultsDiv.innerHTML = `<li>**${foundCount} Active Subdomains Found:**</li>` + resultListHtml;
        }
    }
});