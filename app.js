// State management for Data Table Explorer
let currentTable = 'leaderboard'; // 'leaderboard' or 'passengers'
let currentPage = 1;
const rowsPerPage = 15;
let filteredData = [];
let tableSortColumn = '';
let tableSortAscending = true;

// Active Charts instances
let scoreDistChart = null;
let teamSizesChart = null;
let subsVsScoreChart = null;
let survivalClassGenderChart = null;
let ageSurvivalChart = null;
let familySurvivalChart = null;

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    // 1. Calculate and render metrics
    initLeaderboardMetrics();
    initPassengerMetrics();
    
    // 2. Initialize charts
    initAllCharts();
    
    // 3. Initialize Data Explorer table
    switchTableDataSource('leaderboard');
});

// Tab Switcher
function switchTab(tabId) {
    // Update active tab buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
        if (btn.getAttribute('onclick').includes(tabId)) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });

    // Update active panels
    document.querySelectorAll('.tab-panel').forEach(panel => {
        if (panel.id === `panel-${tabId}`) {
            panel.classList.add('active');
        } else {
            panel.classList.remove('active');
        }
    });
    
    // Trigger chart resize if needed to prevent rendering issues on hidden panels
    if (tabId === 'leaderboard' || tabId === 'passengers') {
        initAllCharts();
    }
}

// ----------------------------------------------------
// METRICS INITIALIZATION
// ----------------------------------------------------
function initLeaderboardMetrics() {
    const data = window.leaderboardData || [];
    if (!data.length) return;
    
    document.getElementById('lb-stat-total').innerText = data.length.toLocaleString();
    
    // Median Score
    const scores = data.map(d => d.Score).sort((a, b) => a - b);
    const mid = Math.floor(scores.length / 2);
    const median = scores.length % 2 !== 0 ? scores[mid] : (scores[mid - 1] + scores[mid]) / 2;
    document.getElementById('lb-stat-median-score').innerText = median.toFixed(5);
    
    // Perfect scores
    const perfectCount = data.filter(d => d.Score >= 1.0).length;
    document.getElementById('lb-stat-perfect').innerText = perfectCount.toLocaleString();
    
    const perfectPct = ((perfectCount / data.length) * 100).toFixed(2);
    document.getElementById('lb-stat-perfect-pct').innerText = `${perfectPct}%`;
    
    // Max submissions
    const maxSubs = Math.max(...data.map(d => d.SubmissionCount));
    document.getElementById('lb-stat-max-subs').innerText = maxSubs.toLocaleString();
}

function initPassengerMetrics() {
    const data = window.passengerData || [];
    if (!data.length) return;
    
    document.getElementById('ps-stat-total').innerText = data.length.toLocaleString();
    
    // Survival rate
    const survivors = data.filter(d => d.Survived === 1).length;
    const survivalRate = ((survivors / data.length) * 100).toFixed(1);
    document.getElementById('ps-stat-survival-rate').innerText = `${survivalRate}%`;
    
    // Females
    const females = data.filter(d => d.Sex === 'female');
    const femaleSurvivors = females.filter(d => d.Survived === 1).length;
    const femaleSurvivalRate = females.length ? ((femaleSurvivors / females.length) * 100).toFixed(1) : 0;
    document.getElementById('ps-stat-females').innerText = females.length.toLocaleString();
    document.getElementById('ps-stat-female-survival-rate').innerText = `Female survival rate: ${femaleSurvivalRate}%`;
    
    // Males
    const males = data.filter(d => d.Sex === 'male');
    const maleSurvivors = males.filter(d => d.Survived === 1).length;
    const maleSurvivalRate = males.length ? ((maleSurvivors / males.length) * 100).toFixed(1) : 0;
    document.getElementById('ps-stat-males').innerText = males.length.toLocaleString();
    document.getElementById('ps-stat-male-survival-rate').innerText = `Male survival rate: ${maleSurvivalRate}%`;
}

// ----------------------------------------------------
// CHART GENERATORS & CHART.JS CONFIGURATION
// ----------------------------------------------------
const chartTheme = {
    gridColor: 'rgba(255, 255, 255, 0.08)',
    textColor: '#9ca3af',
    primaryColor: '#6366f1',
    secondaryColor: '#06b6d4',
    successColor: '#10b981',
    dangerColor: '#f43f5e',
    tooltipBg: 'rgba(17, 24, 39, 0.95)',
    tooltipBorder: 'rgba(255, 255, 255, 0.15)'
};

function initAllCharts() {
    // Shared chart options template
    const getBaseOptions = (titleX, titleY) => ({
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                labels: {
                    color: chartTheme.textColor,
                    font: { family: 'Inter', size: 11 }
                }
            },
            tooltip: {
                backgroundColor: chartTheme.tooltipBg,
                borderColor: chartTheme.tooltipBorder,
                borderWidth: 1,
                titleColor: '#ffffff',
                bodyColor: '#e5e7eb',
                titleFont: { family: 'Outfit', weight: 'bold' },
                bodyFont: { family: 'Inter' },
                padding: 10,
                cornerRadius: 8
            }
        },
        scales: {
            x: {
                grid: { color: chartTheme.gridColor },
                ticks: { color: chartTheme.textColor, font: { family: 'Inter', size: 10 } },
                title: { display: !!titleX, text: titleX, color: chartTheme.textColor, font: { family: 'Inter', size: 12, weight: 'bold' } }
            },
            y: {
                grid: { color: chartTheme.gridColor },
                ticks: { color: chartTheme.textColor, font: { family: 'Inter', size: 10 } },
                title: { display: !!titleY, text: titleY, color: chartTheme.textColor, font: { family: 'Inter', size: 12, weight: 'bold' } }
            }
        }
    });

    // --- CHART 1: SCORE DISTRIBUTION (LEADERBOARD) ---
    const lbData = window.leaderboardData || [];
    if (lbData.length && !scoreDistChart) {
        renderScoreChart('all');
    }

    // --- CHART 2: TEAM SIZES (LEADERBOARD) ---
    if (lbData.length && !teamSizesChart) {
        const teamSizes = {};
        lbData.forEach(d => {
            teamSizes[d.TeamSize] = (teamSizes[d.TeamSize] || 0) + 1;
        });

        const ctx = document.getElementById('chart-team-sizes').getContext('2d');
        teamSizesChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: Object.keys(teamSizes).map(s => `${s} Member${s > 1 ? 's' : ''}`),
                datasets: [{
                    label: 'Number of Teams',
                    data: Object.values(teamSizes),
                    backgroundColor: chartTheme.primaryColor,
                    borderColor: 'rgba(99, 102, 241, 0.8)',
                    borderWidth: 1,
                    borderRadius: 6
                }]
            },
            options: {
                ...getBaseOptions('Team Composition', 'Count'),
                plugins: {
                    ...getBaseOptions().plugins,
                    legend: { display: false }
                }
            }
        });
    }

    // --- CHART 3: SUBMISSIONS VS SCORE SCATTER (LEADERBOARD) ---
    if (lbData.length && !subsVsScoreChart) {
        // Sample down to 2500 points for canvas speed
        const sampledData = [];
        const step = Math.max(1, Math.floor(lbData.length / 2500));
        for (let i = 0; i < lbData.length; i += step) {
            sampledData.push({
                x: lbData[i].SubmissionCount,
                y: lbData[i].Score
            });
        }

        const ctx = document.getElementById('chart-submissions-vs-score').getContext('2d');
        subsVsScoreChart = new Chart(ctx, {
            type: 'scatter',
            data: {
                datasets: [{
                    label: 'Team Entries',
                    data: sampledData,
                    backgroundColor: 'rgba(6, 182, 212, 0.4)',
                    borderColor: 'transparent',
                    pointRadius: 2,
                    pointHoverRadius: 5
                }]
            },
            options: {
                ...getBaseOptions('Submission Count', 'Score (Accuracy)'),
                plugins: {
                    ...getBaseOptions().plugins,
                    legend: { display: false }
                }
            }
        });
    }

    // --- PASSENGER CHARTS ---
    const psData = window.passengerData || [];
    if (psData.length) {
        // --- CHART 4: CLASS & GENDER SURVIVAL ---
        if (!survivalClassGenderChart) {
            // Group and compute survival rates
            const groups = {
                '1st Class': { maleTotal: 0, maleSurv: 0, femaleTotal: 0, femaleSurv: 0 },
                '2nd Class': { maleTotal: 0, maleSurv: 0, femaleTotal: 0, femaleSurv: 0 },
                '3rd Class': { maleTotal: 0, maleSurv: 0, femaleTotal: 0, femaleSurv: 0 }
            };

            psData.forEach(d => {
                const classLabel = `${d.Pclass === 1 ? '1st' : d.Pclass === 2 ? '2nd' : '3rd'} Class`;
                if (d.Sex === 'male') {
                    groups[classLabel].maleTotal++;
                    if (d.Survived === 1) groups[classLabel].maleSurv++;
                } else {
                    groups[classLabel].femaleTotal++;
                    if (d.Survived === 1) groups[classLabel].femaleSurv++;
                }
            });

            const classes = Object.keys(groups);
            const maleRates = classes.map(c => groups[c].maleTotal ? (groups[c].maleSurv / groups[c].maleTotal) * 100 : 0);
            const femaleRates = classes.map(c => groups[c].femaleTotal ? (groups[c].femaleSurv / groups[c].femaleTotal) * 100 : 0);

            const ctx = document.getElementById('chart-passenger-survival-class-gender').getContext('2d');
            survivalClassGenderChart = new Chart(ctx, {
                type: 'bar',
                data: {
                    labels: classes,
                    datasets: [
                        {
                            label: 'Females',
                            data: femaleRates,
                            backgroundColor: chartTheme.dangerColor,
                            borderRadius: 6
                        },
                        {
                            label: 'Males',
                            data: maleRates,
                            backgroundColor: chartTheme.secondaryColor,
                            borderRadius: 6
                        }
                    ]
                },
                options: {
                    ...getBaseOptions('Passenger Class', 'Survival Rate (%)'),
                    scales: {
                        ...getBaseOptions().scales,
                        y: {
                            ...getBaseOptions().scales.y,
                            max: 100
                        }
                    }
                }
            });
        }

        // --- CHART 5: AGE SURVIVAL DISTRIBUTION ---
        if (!ageSurvivalChart) {
            // Bin ages: 0-9, 10-19, 20-29, etc.
            const ageBins = ['0-9', '10-19', '20-29', '30-39', '40-49', '50-59', '60-69', '70+'];
            const survivedAges = Array(8).fill(0);
            const diedAges = Array(8).fill(0);

            psData.forEach(d => {
                const age = d.Age;
                let binIdx = 7; // default 70+
                if (age < 10) binIdx = 0;
                else if (age < 20) binIdx = 1;
                else if (age < 30) binIdx = 2;
                else if (age < 40) binIdx = 3;
                else if (age < 50) binIdx = 4;
                else if (age < 60) binIdx = 5;
                else if (age < 70) binIdx = 6;

                if (d.Survived === 1) {
                    survivedAges[binIdx]++;
                } else {
                    diedAges[binIdx]++;
                }
            });

            const ctx = document.getElementById('chart-passenger-age-survival').getContext('2d');
            ageSurvivalChart = new Chart(ctx, {
                type: 'bar',
                data: {
                    labels: ageBins,
                    datasets: [
                        {
                            label: 'Survived',
                            data: survivedAges,
                            backgroundColor: chartTheme.successColor,
                            stack: 'Stack 0'
                        },
                        {
                            label: 'Deceased',
                            data: diedAges,
                            backgroundColor: 'rgba(244, 63, 94, 0.4)',
                            stack: 'Stack 0'
                        }
                    ]
                },
                options: {
                    ...getBaseOptions('Age Group', 'Passenger Count'),
                    scales: {
                        ...getBaseOptions().scales,
                        x: {
                            ...getBaseOptions().scales.x,
                            stacked: true
                        },
                        y: {
                            ...getBaseOptions().scales.y,
                            stacked: true
                        }
                    }
                }
            });
        }

        // --- CHART 6: FAMILY SIZE SURVIVAL ---
        if (!familySurvivalChart) {
            const familySizes = {};
            psData.forEach(d => {
                const fSize = d.FamilySize;
                if (!familySizes[fSize]) {
                    familySizes[fSize] = { total: 0, survived: 0 };
                }
                familySizes[fSize].total++;
                if (d.Survived === 1) familySizes[fSize].survived++;
            });

            const sizes = Object.keys(familySizes).sort((a, b) => a - b);
            const survivalRates = sizes.map(s => (familySizes[s].survived / familySizes[s].total) * 100);

            const ctx = document.getElementById('chart-passenger-family-survival').getContext('2d');
            familySurvivalChart = new Chart(ctx, {
                type: 'line',
                data: {
                    labels: sizes.map(s => `${s} Person${s > 1 ? 's' : ''}`),
                    datasets: [{
                        label: 'Survival Rate (%)',
                        data: survivalRates,
                        borderColor: chartTheme.primaryColor,
                        backgroundColor: 'rgba(99, 102, 241, 0.1)',
                        fill: true,
                        tension: 0.3,
                        pointRadius: 4,
                        pointHoverRadius: 6,
                        borderWidth: 3
                    }]
                },
                options: {
                    ...getBaseOptions('Family Size', 'Survival Probability (%)'),
                    scales: {
                        ...getBaseOptions().scales,
                        y: {
                            ...getBaseOptions().scales.y,
                            max: 100,
                            min: 0
                        }
                    }
                }
            });
        }
    }
}

// Function to support leaderboard filtering options
function filterScoreChart(filterType) {
    document.querySelectorAll('#panel-leaderboard .chart-controls button').forEach(btn => {
        if (btn.id === `btn-score-${filterType}`) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });
    renderScoreChart(filterType);
}

function renderScoreChart(filterType) {
    const data = window.leaderboardData || [];
    let scores = data.map(d => d.Score);
    
    // Bin config
    let binCount = 30;
    let minScore = 0.0;
    let maxScore = 1.0;

    if (filterType === 'perfect') {
        // Zoom in to top range
        scores = scores.filter(s => s >= 0.75);
        minScore = 0.75;
        binCount = 20;
    }

    // Build bins
    const binSize = (maxScore - minScore) / binCount;
    const bins = Array(binCount).fill(0);
    const binLabels = [];

    for (let i = 0; i < binCount; i++) {
        const start = minScore + i * binSize;
        const end = start + binSize;
        binLabels.push(`${start.toFixed(2)}-${end.toFixed(2)}`);
    }

    scores.forEach(s => {
        let idx = Math.floor((s - minScore) / binSize);
        if (idx >= binCount) idx = binCount - 1;
        if (idx < 0) idx = 0;
        bins[idx]++;
    });

    const ctx = document.getElementById('chart-score-dist').getContext('2d');
    
    if (scoreDistChart) {
        scoreDistChart.destroy();
    }

    scoreDistChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: binLabels,
            datasets: [{
                label: 'Team Count',
                data: bins,
                backgroundColor: chartTheme.secondaryColor,
                borderColor: 'rgba(6, 182, 212, 0.8)',
                borderWidth: 1,
                borderRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: chartTheme.tooltipBg,
                    borderColor: chartTheme.tooltipBorder,
                    borderWidth: 1,
                    titleColor: '#ffffff',
                    bodyColor: '#e5e7eb'
                }
            },
            scales: {
                x: {
                    grid: { color: chartTheme.gridColor },
                    ticks: {
                        color: chartTheme.textColor,
                        font: { size: 9 },
                        maxRotation: 45,
                        minRotation: 45
                    }
                },
                y: {
                    grid: { color: chartTheme.gridColor },
                    ticks: { color: chartTheme.textColor }
                }
            }
        }
    });
}

// ----------------------------------------------------
// DATA TABLE EXPLORER LOGIC
// ----------------------------------------------------
function switchTableDataSource(type) {
    currentTable = type;
    currentPage = 1;
    
    // Toggle active buttons
    const btnLb = document.getElementById('btn-table-lb');
    const btnPs = document.getElementById('btn-table-ps');
    if (type === 'leaderboard') {
        btnLb.classList.add('active');
        btnPs.classList.remove('active');
        filteredData = [...(window.leaderboardData || [])];
    } else {
        btnPs.classList.add('active');
        btnLb.classList.remove('active');
        filteredData = [...(window.passengerData || [])];
    }

    // Reset search
    document.getElementById('table-search').value = '';
    
    // Render headers and items
    renderTableHeaders();
    renderTablePage();
}

function renderTableHeaders() {
    const headerRow = document.getElementById('table-headers');
    headerRow.innerHTML = '';
    
    let columns = [];
    if (currentTable === 'leaderboard') {
        columns = [
            { key: 'Rank', label: 'Rank' },
            { key: 'TeamName', label: 'Team Name' },
            { key: 'Score', label: 'Score' },
            { key: 'SubmissionCount', label: 'Submissions' },
            { key: 'TeamSize', label: 'Team Size' },
            { key: 'LastSubmissionDate', label: 'Submission Date' }
        ];
    } else {
        columns = [
            { key: 'PassengerId', label: 'ID' },
            { key: 'Survived', label: 'Survived' },
            { key: 'Pclass', label: 'Class' },
            { key: 'Name', label: 'Passenger Name' },
            { key: 'Sex', label: 'Gender' },
            { key: 'Age', label: 'Age' },
            { key: 'FamilySize', label: 'Family' },
            { key: 'Embarked', label: 'Port' }
        ];
    }

    columns.forEach(col => {
        const th = document.createElement('th');
        th.innerText = col.label;
        th.onclick = () => sortTable(col.key);
        headerRow.appendChild(th);
    });
}

function renderTablePage() {
    const tbody = document.getElementById('table-body');
    tbody.innerHTML = '';

    const startIdx = (currentPage - 1) * rowsPerPage;
    const endIdx = Math.min(startIdx + rowsPerPage, filteredData.length);
    
    const pageItems = filteredData.slice(startIdx, endIdx);

    if (pageItems.length === 0) {
        const row = document.createElement('tr');
        const colSpan = currentTable === 'leaderboard' ? 6 : 8;
        row.innerHTML = `<td colspan="${colSpan}" style="text-align: center; color: var(--text-muted); padding: 3rem 0;">No matching records found</td>`;
        tbody.appendChild(row);
        
        // Update pagination UI
        document.getElementById('pagination-info').innerText = 'Showing 0 to 0 of 0 entries';
        document.getElementById('btn-prev').disabled = true;
        document.getElementById('btn-next').disabled = true;
        return;
    }

    pageItems.forEach(item => {
        const row = document.createElement('tr');
        
        if (currentTable === 'leaderboard') {
            row.innerHTML = `
                <td style="font-weight: 600;">#${item.Rank}</td>
                <td style="color: #ffffff; font-weight: 500;">${escapeHTML(item.TeamName)}</td>
                <td style="color: var(--color-secondary); font-weight: 600;">${Number(item.Score).toFixed(5)}</td>
                <td>${item.SubmissionCount}</td>
                <td>${item.TeamSize} member${item.TeamSize > 1 ? 's' : ''}</td>
                <td style="font-size: 0.8rem; color: var(--text-secondary);">${item.LastSubmissionDate.replace('T', ' ')}</td>
            `;
        } else {
            const survivalPill = item.Survived === 1 
                ? '<span class="pill pill-success">Survived</span>' 
                : '<span class="pill pill-danger">Died</span>';
                
            row.innerHTML = `
                <td>${item.PassengerId}</td>
                <td>${survivalPill}</td>
                <td>${item.Pclass} Class</td>
                <td style="color: #ffffff; font-weight: 500;">${escapeHTML(item.Name)}</td>
                <td>${item.Sex.charAt(0).toUpperCase() + item.Sex.slice(1)}</td>
                <td>${Math.round(item.Age)} yrs</td>
                <td>${item.FamilySize}</td>
                <td>${item.Embarked}</td>
            `;
        }
        tbody.appendChild(row);
    });

    // Update pagination UI
    document.getElementById('pagination-info').innerText = 
        `Showing ${startIdx + 1} to ${endIdx} of ${filteredData.length.toLocaleString()} entries`;
        
    document.getElementById('btn-prev').disabled = currentPage === 1;
    document.getElementById('btn-next').disabled = endIdx >= filteredData.length;
}

function handleSearch() {
    const query = document.getElementById('table-search').value.toLowerCase().trim();
    const sourceData = currentTable === 'leaderboard' 
        ? (window.leaderboardData || []) 
        : (window.passengerData || []);
        
    if (!query) {
        filteredData = [...sourceData];
    } else {
        if (currentTable === 'leaderboard') {
            filteredData = sourceData.filter(d => 
                d.TeamName.toLowerCase().includes(query) ||
                d.TeamMemberUserNames.toLowerCase().includes(query)
            );
        } else {
            filteredData = sourceData.filter(d => 
                d.Name.toLowerCase().includes(query) ||
                d.Sex.toLowerCase().includes(query) ||
                (d.Cabin && d.Cabin.toLowerCase().includes(query))
            );
        }
    }
    
    currentPage = 1;
    renderTablePage();
}

function changePage(direction) {
    currentPage += direction;
    renderTablePage();
}

function sortTable(key) {
    if (tableSortColumn === key) {
        tableSortAscending = !tableSortAscending;
    } else {
        tableSortColumn = key;
        tableSortAscending = true;
    }

    filteredData.sort((a, b) => {
        let valA = a[key];
        let valB = b[key];

        // Handle string casing issues
        if (typeof valA === 'string') valA = valA.toLowerCase();
        if (typeof valB === 'string') valB = valB.toLowerCase();

        if (valA < valB) return tableSortAscending ? -1 : 1;
        if (valA > valB) return tableSortAscending ? 1 : -1;
        return 0;
    });

    currentPage = 1;
    renderTablePage();
}

function escapeHTML(str) {
    if (!str) return '';
    return str.replace(/[&<>'"]/g, 
        tag => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;'
        }[tag] || tag)
    );
}
