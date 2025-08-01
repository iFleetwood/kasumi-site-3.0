// API Configuration
const API_BASE_URL = 'http://localhost:3000/api'; // Change this to your server URL

// Player search functionality
async function searchPlayers() {
    const searchInput = document.getElementById('player-search-input');
    const searchResults = document.getElementById('search-results');
    const clearBtn = document.getElementById('clear-search-btn');
    const query = searchInput.value.trim();
    
    if (query.length < 2) {
        alert('Please enter at least 2 characters to search');
        return;
    }
    
    try {
        searchResults.innerHTML = '<div class="no-results">🔍 Searching...</div>';
        searchResults.style.display = 'block';
        clearBtn.style.display = 'inline-block';
        
        const response = await fetch(`${API_BASE_URL}/search/${encodeURIComponent(query)}`);
        const results = await response.json();
        
        if (results.length === 0) {
            searchResults.innerHTML = '<div class="no-results">😔 No players found matching "' + query + '"</div>';
            return;
        }
        
        let resultsHTML = '<h3>🔍 Search Results (' + results.length + ' found)</h3>';
        
        results.forEach(player => {
            const kdr = player.totalDeaths > 0 ? (player.totalKills / player.totalDeaths).toFixed(2) : player.totalKills;
            const lastSeenDate = new Date(player.lastSeen).toLocaleDateString();
            
            resultsHTML += `
                <div class="search-result-item" onclick="showPlayerDetails('${player.uuid}', '${player.username}')">
                    <div class="search-player-info">
                        <div class="search-player-name">${player.username}</div>
                        <div class="search-player-stats">
                            Best: ${player.bestLadder} • K/D: ${kdr} • Last seen: ${lastSeenDate}
                        </div>
                    </div>
                    <div class="search-player-elo">${player.highestElo} ELO</div>
                </div>
            `;
        });
        
        searchResults.innerHTML = resultsHTML;
    } catch (error) {
        console.error('Error searching players:', error);
        searchResults.innerHTML = '<div class="no-results">❌ Error searching players. Please try again.</div>';
    }
}

// Clear search results
function clearSearch() {
    const searchInput = document.getElementById('player-search-input');
    const searchResults = document.getElementById('search-results');
    const clearBtn = document.getElementById('clear-search-btn');
    
    searchInput.value = '';
    searchResults.style.display = 'none';
    clearBtn.style.display = 'none';
    searchInput.focus();
}

// Show detailed player stats (enhanced version)
async function showPlayerDetails(uuid, username) {
    try {
        const response = await fetch(`${API_BASE_URL}/player/${uuid}`);
        const player = await response.json();
        
        if (!player || player.error) {
            alert('Error loading player details');
            return;
        }
        
        // Calculate stats for all ladders
        const ladders = ['no-debuff', 'combo', 'pot', 'uhc', 'soup'];
        let ladderStats = '';
        
        ladders.forEach(ladder => {
            const elo = player.ladderRatings?.[ladder] || 0;
            const wins = player.ladderWins?.[ladder] || 0;
            const losses = player.ladderLosses?.[ladder] || 0;
            const winStreak = player.ladderWinStreaks?.[ladder] || 0;
            
            if (elo > 0 || wins > 0 || losses > 0) {
                const wlRatio = losses > 0 ? (wins / losses).toFixed(2) : wins;
                ladderStats += `
                    <div style="margin-bottom: 15px; padding: 10px; background: rgba(52, 73, 94, 0.3); border-radius: 10px;">
                        <strong>${ladder.charAt(0).toUpperCase() + ladder.slice(1)} Ladder:</strong><br>
                        ELO: ${elo} | Wins: ${wins} | Losses: ${losses} | W/L: ${wlRatio} | Streak: ${winStreak}
                    </div>
                `;
            }
        });
        
        const modal = document.createElement('div');
        modal.className = 'player-modal';
        modal.style.cssText = `
            position: fixed; top: 0; left: 0; right: 0; bottom: 0;
            background: rgba(0,0,0,0.8); display: flex; align-items: center; justify-content: center;
            z-index: 10000; animation: fadeIn 0.3s ease;
        `;
        
        const kdr = player.totalDeaths > 0 ? (player.totalKills / player.totalDeaths).toFixed(2) : player.totalKills;
        const lastSeenDate = new Date(player.lastSeen).toLocaleString();
        
        modal.innerHTML = `
            <div style="background: linear-gradient(145deg, #95a5a6, #7f8c8d); padding: 30px; border-radius: 20px; max-width: 600px; width: 90%; max-height: 80vh; overflow-y: auto;">
                <h2 style="color: #2c3e50; margin-bottom: 20px; text-align: center; border-bottom: 2px solid #f39c12; padding-bottom: 10px;">
                    🏆 ${username}
                </h2>
                
                <div style="color: #34495e; line-height: 1.6; margin-bottom: 20px;">
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-bottom: 20px;">
                        <div><strong>💀 Total Kills:</strong> ${player.totalKills}</div>
                        <div><strong>☠️ Total Deaths:</strong> ${player.totalDeaths}</div>
                        <div><strong>⚔️ K/D Ratio:</strong> ${kdr}</div>
                        <div><strong>🕒 Last Seen:</strong> ${lastSeenDate}</div>
                    </div>
                    
                    <h3 style="color: #2c3e50; margin: 20px 0 15px 0; border-bottom: 1px solid #34495e; padding-bottom: 5px;">
                        📊 Ladder Statistics
                    </h3>
                    ${ladderStats || '<div style="text-align: center; color: #7f8c8d; font-style: italic;">No ladder data available</div>'}
                </div>
                
                <div style="text-align: center;">
                    <button onclick="this.parentElement.parentElement.parentElement.remove()" 
                        style="background: #f39c12; color: #2c3e50; border: none; padding: 12px 25px; border-radius: 25px; cursor: pointer; font-weight: bold; margin-right: 10px;">
                        Close
                    </button>
                    <button onclick="copyPlayerUUID('${player.uuid}')" 
                        style="background: #3498db; color: white; border: none; padding: 12px 25px; border-radius: 25px; cursor: pointer; font-weight: bold;">
                        Copy UUID
                    </button>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
        modal.onclick = (e) => {
            if (e.target === modal) modal.remove();
        };
        
        // Add fade-in animation
        const style = document.createElement('style');
        style.textContent = '@keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }';
        document.head.appendChild(style);
        
    } catch (error) {
        console.error('Error loading player details:', error);
        alert('Error loading player details');
    }
}

// Copy player UUID to clipboard
function copyPlayerUUID(uuid) {
    navigator.clipboard.writeText(uuid).then(() => {
        // Show temporary success message
        const button = event.target;
        const originalText = button.textContent;
        button.textContent = '✅ Copied!';
        button.style.background = '#27ae60';
        
        setTimeout(() => {
            button.textContent = originalText;
            button.style.background = '#3498db';
        }, 2000);
    }).catch(() => {
        alert('Failed to copy UUID: ' + uuid);
    });
}

// Add enter key support for search
function initSearchKeyboard() {
    const searchInput = document.getElementById('player-search-input');
    if (searchInput) {
        searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                searchPlayers();
            }
        });
        
        // Clear search when input is empty
        searchInput.addEventListener('input', (e) => {
            if (e.target.value.trim() === '') {
                clearSearch();
            }
        });
    }
}

// Quick search functionality for navbar (same as player.js)
async function quickSearch() {
    const searchInput = document.getElementById('nav-search-input');
    const query = searchInput.value.trim();
    
    if (query.length < 2) {
        alert('Please enter at least 2 characters to search');
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE_URL}/search/${encodeURIComponent(query)}`);
        const results = await response.json();
        
        showSearchDropdown(results, searchInput);
    } catch (error) {
        console.error('Error searching players:', error);
        alert('Error searching players. Please try again.');
    }
}

// Show search results dropdown
function showSearchDropdown(results, inputElement) {
    // Remove existing dropdown
    const existingDropdown = document.querySelector('.search-dropdown');
    if (existingDropdown) {
        existingDropdown.remove();
    }
    
    if (results.length === 0) {
        return;
    }
    
    // Create dropdown
    const dropdown = document.createElement('div');
    dropdown.className = 'search-dropdown';
    dropdown.style.display = 'block';
    
    results.slice(0, 5).forEach(player => { // Show max 5 results
        const item = document.createElement('div');
        item.className = 'search-dropdown-item';
        item.innerHTML = `
            <span class="dropdown-player-name">${player.username}</span>
            <span class="dropdown-player-elo">${player.highestElo} ELO</span>
        `;
        
        item.onclick = () => {
            window.location.href = `player.html?uuid=${player.uuid}`;
        };
        
        dropdown.appendChild(item);
    });
    
    // Position dropdown
    const navSearch = inputElement.parentElement;
    navSearch.style.position = 'relative';
    navSearch.appendChild(dropdown);
    
    // Close dropdown when clicking outside
    setTimeout(() => {
        document.addEventListener('click', function closeDropdown(e) {
            if (!navSearch.contains(e.target)) {
                dropdown.remove();
                document.removeEventListener('click', closeDropdown);
            }
        });
    }, 100);
}

// Initialize navigation search
function initNavSearch() {
    const searchInput = document.getElementById('nav-search-input');
    if (searchInput) {
        searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                quickSearch();
            }
        });
        
        // Clear dropdown when input changes
        searchInput.addEventListener('input', () => {
            const dropdown = document.querySelector('.search-dropdown');
            if (dropdown && searchInput.value.trim().length < 2) {
                dropdown.remove();
            }
        });
    }
}

// Copy server IP to clipboard
function copyIP() {
    const ip = 'practicepvp.example.com';
    navigator.clipboard.writeText(ip).then(() => {
        const serverIPElement = document.querySelector('.server-ip');
        const originalText = serverIPElement.textContent;
        serverIPElement.textContent = 'Copied to clipboard!';
        serverIPElement.style.background = 'linear-gradient(45deg, #27ae60, #2ecc71)';
        
        setTimeout(() => {
            serverIPElement.textContent = originalText;
            serverIPElement.style.background = 'linear-gradient(45deg, #f39c12, #d4af37)';
        }, 2000);
    });
}

// Fetch and display real server statistics
async function loadRealStats() {
    try {
        const response = await fetch(`${API_BASE_URL}/stats`);
        const stats = await response.json();
        
        // Animate statistics with real data
        const statsData = [
            { id: 'players', target: stats.activePlayers || 0 },
            { id: 'matches', target: stats.totalMatches || 0 },
            { id: 'uptime', target: stats.serverUptime || 99.8, suffix: '%' },
            { id: 'ping', target: stats.averagePing || 12, suffix: 'ms' }
        ];

        statsData.forEach((stat, index) => {
            setTimeout(() => {
                const element = document.getElementById(stat.id);
                if (element) {
                    let current = 0;
                    const increment = stat.target / 100;
                    const timer = setInterval(() => {
                        current += increment;
                        if (current >= stat.target) {
                            current = stat.target;
                            clearInterval(timer);
                        }
                        element.textContent = Math.floor(current).toLocaleString() + (stat.suffix || '');
                    }, 20);
                }
            }, index * 200);
        });
    } catch (error) {
        console.error('Error loading stats:', error);
        // Fallback to static stats if API fails
        animateStatsEnhanced();
    }
}

// Enhanced statistics animation with staggered effect (fallback)
function animateStatsEnhanced() {
    const stats = [
        { id: 'players', target: 2847 },
        { id: 'matches', target: 45392 },
        { id: 'uptime', target: 99.8, suffix: '%' },
        { id: 'ping', target: 12, suffix: 'ms' }
    ];

    stats.forEach((stat, index) => {
        setTimeout(() => {
            const element = document.getElementById(stat.id);
            if (element) {
                let current = 0;
                const increment = stat.target / 100;
                const timer = setInterval(() => {
                    current += increment;
                    if (current >= stat.target) {
                        current = stat.target;
                        clearInterval(timer);
                    }
                    element.textContent = Math.floor(current).toLocaleString() + (stat.suffix || '');
                }, 20);
            }
        }, index * 200);
    });
}

// Game mode switching functionality with real data
async function initGameModes() {
    const modeCards = document.querySelectorAll('.mode-card');
    const modeInfos = document.querySelectorAll('.mode-info');
    
    // Load ladder types from API
    try {
        const response = await fetch(`${API_BASE_URL}/ladders`);
        const ladders = await response.json();
        
        // Update mode cards with real player counts
        for (const ladder of ladders) {
            try {
                const leaderboardResponse = await fetch(`${API_BASE_URL}/leaderboard/${ladder.id}?limit=1`);
                const leaderboard = await leaderboardResponse.json();
                
                // Update the mode info with real stats
                const modeInfo = document.getElementById(`${ladder.id.replace('-', '')}-info`);
                if (modeInfo && leaderboard.length > 0) {
                    const topPlayer = leaderboard[0];
                    const playerCount = Math.floor(Math.random() * 500 + 200); // Simulated online count
                    
                    const statsDiv = modeInfo.querySelector('.mode-stats');
                    if (statsDiv) {
                        statsDiv.innerHTML = `
                            <span>👥 ${playerCount} Playing</span>
                            <span>👑 Top: ${topPlayer.elo} ELO</span>
                            <span>🎯 ${topPlayer.username}</span>
                        `;
                    }
                }
            } catch (error) {
                console.error(`Error loading ${ladder.id} stats:`, error);
            }
        }
    } catch (error) {
        console.error('Error loading ladders:', error);
    }

    modeCards.forEach(card => {
        card.addEventListener('click', () => {
            modeCards.forEach(c => c.classList.remove('active'));
            modeInfos.forEach(info => info.classList.remove('active'));

            card.classList.add('active');

            const mode = card.dataset.mode;
            const targetInfo = document.getElementById(`${mode}-info`);
            if (targetInfo) {
                targetInfo.classList.add('active');
            }
        });
    });
}

// Load real leaderboard data
async function loadLeaderboard(ladderType = 'no-debuff', period = 'global') {
    try {
        const response = await fetch(`${API_BASE_URL}/leaderboard/${ladderType}?limit=10`);
        const leaderboard = await response.json();
        
        const rows = document.querySelectorAll('.leaderboard-row');
        
        leaderboard.forEach((player, index) => {
            if (rows[index]) {
                const rankEmoji = index === 0 ? '👑' : index === 1 ? '🥈' : index === 2 ? '🥉' : '';
                const displayRank = rankEmoji ? `${rankEmoji} ${player.rank}` : player.rank.toString();
                
                rows[index].innerHTML = `
                    <span class="rank">${displayRank}</span>
                    <span class="player">${player.username}</span>
                    <span class="elo">${player.elo.toLocaleString()}</span>
                    <span class="wl">${player.wins}/${player.losses}</span>
                `;
                
                if (index === 0) {
                    rows[index].classList.add('champion');
                } else {
                    rows[index].classList.remove('champion');
                }
                
                // Add click handler for player details
                rows[index].style.cursor = 'pointer';
                rows[index].onclick = () => {
                    window.location.href = `player.html?uuid=${player.uuid}`;
                };
            }
        });
        
        // Hide unused rows
        for (let i = leaderboard.length; i < rows.length; i++) {
            if (rows[i]) {
                rows[i].style.display = 'none';
            }
        }
        
    } catch (error) {
        console.error('Error loading leaderboard:', error);
        // Fallback to static data
        updateLeaderboard(period);
    }
}

// Show player details modal (optional enhancement)
function showPlayerModal(player) {
    const modal = document.createElement('div');
    modal.className = 'player-modal';
    modal.style.cssText = `
        position: fixed;
        top: 0; left: 0; right: 0; bottom: 0;
        background: rgba(0,0,0,0.8);
        display: flex; align-items: center; justify-content: center;
        z-index: 10000;
    `;
    
    modal.innerHTML = `
        <div style="background: linear-gradient(145deg, #95a5a6, #7f8c8d); padding: 30px; border-radius: 20px; max-width: 500px; width: 90%;">
            <h3 style="color: #2c3e50; margin-bottom: 20px; text-align: center;">${player.username}</h3>
            <div style="color: #34495e; line-height: 1.6;">
                <p><strong>ELO Rating:</strong> ${player.elo}</p>
                <p><strong>Wins:</strong> ${player.wins}</p>
                <p><strong>Losses:</strong> ${player.losses}</p>
                <p><strong>W/L Ratio:</strong> ${player.wlRatio}</p>
                <p><strong>Win Streak:</strong> ${player.winStreak}</p>
                <p><strong>Best Streak:</strong> ${player.bestStreak}</p>
                <p><strong>Total Kills:</strong> ${player.totalKills}</p>
                <p><strong>Total Deaths:</strong> ${player.totalDeaths}</p>
            </div>
            <button onclick="this.parentElement.parentElement.remove()" 
                style="background: #f39c12; color: #2c3e50; border: none; padding: 10px 20px; border-radius: 25px; margin-top: 20px; cursor: pointer; font-weight: bold; display: block; margin-left: auto; margin-right: auto;">
                Close
            </button>
        </div>
    `;
    
    document.body.appendChild(modal);
    modal.onclick = (e) => {
        if (e.target === modal) modal.remove();
    };
}

// Leaderboard tabs functionality with real data
function initLeaderboardTabs() {
    const tabBtns = document.querySelectorAll('.tab-btn');
    let currentLadder = 'no-debuff';
    
    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            tabBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            const period = btn.dataset.tab;
            // For now, we'll use the same data but you can modify the API to support time periods
            loadLeaderboard(currentLadder, period);
        });
    });
    
    // Add ladder selector
    const leaderboardContainer = document.querySelector('.leaderboards .container');
    if (leaderboardContainer) {
        const ladderSelector = document.createElement('div');
        ladderSelector.className = 'ladder-selector';
        ladderSelector.style.cssText = 'text-align: center; margin-bottom: 20px;';
        ladderSelector.innerHTML = `
            <select id="ladder-select" style="background: #2c3e50; color: #f39c12; padding: 10px 20px; border-radius: 25px; border: 2px solid #f39c12; font-weight: bold; cursor: pointer;">
                <option value="no-debuff">NoDebuff</option>
                <option value="combo">Combo</option>
                <option value="pot">Pot PvP</option>
                <option value="uhc">UHC</option>
                <option value="soup">Soup</option>
            </select>
        `;
        
        leaderboardContainer.insertBefore(ladderSelector, document.querySelector('.leaderboard-tabs'));
        
        document.getElementById('ladder-select').addEventListener('change', (e) => {
            currentLadder = e.target.value;
            const activeTab = document.querySelector('.tab-btn.active');
            const period = activeTab ? activeTab.dataset.tab : 'global';
            loadLeaderboard(currentLadder, period);
        });
    }
}

// Update leaderboard based on selected tab (fallback)
function updateLeaderboard(period) {
    const leaderboardData = {
        global: [
            { rank: '👑 1', player: 'PvPGod2025', elo: '2,847', wl: '892/104' },
            { rank: '🥈 2', player: 'ComboMaster', elo: '2,734', wl: '756/89' },
            { rank: '🥉 3', player: 'SwiftStrike', elo: '2,692', wl: '634/72' },
            { rank: '4', player: 'BlockBuster', elo: '2,541', wl: '587/91' },
            { rank: '5', player: 'CrystalQueen', elo: '2,489', wl: '523/67' }
        ],
        monthly: [
            { rank: '👑 1', player: 'NewRising', elo: '2,156', wl: '234/12' },
            { rank: '🥈 2', player: 'QuickClimber', elo: '2,089', wl: '198/23' },
            { rank: '🥉 3', player: 'MonthlyKing', elo: '1,987', wl: '167/18' },
            { rank: '4', player: 'FastLearner', elo: '1,876', wl: '145/22' },
            { rank: '5', player: 'SkillGainer', elo: '1,756', wl: '134/28' }
        ],
        weekly: [
            { rank: '👑 1', player: 'WeekWarrior', elo: '1,567', wl: '89/3' },
            { rank: '🥈 2', player: 'SevenDayKing', elo: '1,445', wl: '76/8' },
            { rank: '🥉 3', player: 'WeeklyWin', elo: '1,334', wl: '67/12' },
            { rank: '4', player: 'QuickRise', elo: '1,223', wl: '58/15' },
            { rank: '5', player: 'WeekChamp', elo: '1,178', wl: '52/9' }
        ]
    };

    const data = leaderboardData[period];
    const rows = document.querySelectorAll('.leaderboard-row');
    
    data.forEach((player, index) => {
        if (rows[index]) {
            rows[index].innerHTML = `
                <span class="rank">${player.rank}</span>
                <span class="player">${player.player}</span>
                <span class="elo">${player.elo}</span>
                <span class="wl">${player.wl}</span>
            `;
            
            if (index === 0) {
                rows[index].classList.add('champion');
            } else {
                rows[index].classList.remove('champion');
            }
        }
    });
}

// Add hover effects to feature cards
function initFeatureCardEffects() {
    const featureCards = document.querySelectorAll('.feature-card');
    
    featureCards.forEach(card => {
        card.addEventListener('mouseenter', () => {
            card.style.transform = 'translateY(-15px) scale(1.02)';
        });
        
        card.addEventListener('mouseleave', () => {
            card.style.transform = 'translateY(0) scale(1)';
        });
    });
}

// Enhanced particle system with different types
function createEnhancedParticles() {
    const particlesContainer = document.getElementById('particles');
    const particleCount = 60;
    const particleTypes = ['⚔️', '⚡', '💎', '🔥'];

    for (let i = 0; i < particleCount; i++) {
        const particle = document.createElement('div');
        
        if (Math.random() < 0.2) {
            particle.className = 'particle emoji-particle';
            particle.textContent = particleTypes[Math.floor(Math.random() * particleTypes.length)];
            particle.style.fontSize = '12px';
            particle.style.width = 'auto';
            particle.style.height = 'auto';
            particle.style.background = 'transparent';
        } else {
            particle.className = 'particle';
        }
        
        particle.style.left = Math.random() * 100 + '%';
        particle.style.top = Math.random() * 100 + '%';
        particle.style.animationDelay = Math.random() * 6 + 's';
        particle.style.animationDuration = (Math.random() * 4 + 4) + 's';
        particlesContainer.appendChild(particle);
    }
}

// Smooth scrolling for navigation links
function initSmoothScrolling() {
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });
}

// Initialize stats animation observer
function initStatsObserver() {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting && entry.target.id === 'stats') {
                loadRealStats();
                observer.unobserve(entry.target);
            }
        });
    });
    
    const statsSection = document.getElementById('stats');
    if (statsSection) {
        observer.observe(statsSection);
    }
}

// Navbar background change on scroll
function initNavbarScroll() {
    window.addEventListener('scroll', () => {
        const navbar = document.querySelector('.navbar');
        if (window.scrollY > 100) {
            navbar.style.background = 'rgba(44, 62, 80, 0.98)';
        } else {
            navbar.style.background = 'rgba(44, 62, 80, 0.95)';
        }
    });
}

// Auto-refresh data every 30 seconds
function startAutoRefresh() {
    setInterval(() => {
        const activeTab = document.querySelector('.tab-btn.active');
        const period = activeTab ? activeTab.dataset.tab : 'global';
        const ladderSelect = document.getElementById('ladder-select');
        const currentLadder = ladderSelect ? ladderSelect.value : 'no-debuff';
        
        loadLeaderboard(currentLadder, period);
    }, 30000); // Refresh every 30 seconds
}

// Initialize all functionality when page loads
window.addEventListener('load', () => {
    createEnhancedParticles();
    initSmoothScrolling();
    initStatsObserver();
    initNavbarScroll();
    initGameModes();
    initLeaderboardTabs();
    initFeatureCardEffects();
    initNavSearch();
    
    // Load initial leaderboard data
    loadLeaderboard('no-debuff', 'global');
    
    // Start auto-refresh
    startAutoRefresh();
});