// Enhanced Player Profile JavaScript (building on working simple version)
console.log('🔧 player.js loaded successfully');

let currentPlayer = null;

// Main function - exactly like the working simple version
window.addEventListener('load', function() {
    console.log('🚀 Page loaded, starting...');
    
    // Get UUID from URL
    const params = new URLSearchParams(window.location.search);
    const uuid = params.get('uuid');
    console.log('🔍 UUID =', uuid);
    
    if (!uuid) {
        console.log('❌ No UUID found');
        document.getElementById('error-player').style.display = 'block';
        document.getElementById('loading-player').style.display = 'none';
        document.getElementById('error-message').textContent = 'No player UUID provided in URL';
        return;
    }
    
    // Fetch player data - exactly like working version
    console.log('📡 Fetching player data...');
    fetch('http://localhost:3000/api/player/' + uuid)
        .then(function(response) {
            console.log('📊 API response status =', response.status);
            
            if (!response.ok) {
                throw new Error('HTTP ' + response.status);
            }
            
            return response.json();
        })
        .then(function(data) {
            console.log('✅ API data received =', data);
            
            if (data.error) {
                throw new Error(data.error);
            }
            
            currentPlayer = data;
            showPlayerData(data);
        })
        .catch(function(error) {
            console.log('❌ Error =', error);
            document.getElementById('loading-player').style.display = 'none';
            document.getElementById('error-player').style.display = 'block';
            document.getElementById('error-message').textContent = 'Failed to load player: ' + error.message;
        });
});

// Show player data - enhanced version of the working simple code
function showPlayerData(player) {
    console.log('👤 Displaying player data for:', player.username);
    
    // Hide loading, show content (same as working version)
    document.getElementById('loading-player').style.display = 'none';
    document.getElementById('player-content').style.display = 'block';
    
    // Update page title
    document.title = (player.username || 'Unknown Player') + ' - PracticePvP';
    
    // Update player name
    document.getElementById('player-name').textContent = player.username || 'Unknown Player';
    
    // Update basic stats (safely)
    updateElement('total-kills', (player.totalKills || 0).toLocaleString());
    updateElement('total-deaths', (player.totalDeaths || 0).toLocaleString());
    
    // Calculate and show K/D ratio
    const kdr = player.totalDeaths > 0 ? (player.totalKills / player.totalDeaths).toFixed(2) : (player.totalKills || 0);
    updateElement('kd-ratio', kdr);
    
    // Find and show highest ELO
    let highestElo = 0;
    if (player.ladderRatings) {
        const ladders = ['no-debuff', 'combo', 'pot', 'uhc', 'soup'];
        ladders.forEach(function(ladder) {
            const elo = player.ladderRatings[ladder] || 0;
            if (elo > highestElo) {
                highestElo = elo;
            }
        });
    }
    updateElement('highest-elo', highestElo.toLocaleString());
    
    // Show detailed ladder stats
    showLadderStats(player);
    
    console.log('✅ Player data displayed successfully');
}

// Safe element update function
function updateElement(id, value) {
    const element = document.getElementById(id);
    if (element) {
        element.textContent = value;
    } else {
        console.warn('⚠️ Element not found:', id);
    }
}

// Show ladder statistics
function showLadderStats(player) {
    console.log('📊 Showing ladder stats...');
    
    const container = document.getElementById('ladder-stats');
    if (!container) {
        console.warn('⚠️ Ladder stats container not found');
        return;
    }
    
    const ladders = ['no-debuff', 'combo', 'pot', 'uhc', 'soup'];
    const ladderNames = {
        'no-debuff': '🍯 NoDebuff',
        'combo': '⚔️ Combo',
        'pot': '🧪 Pot PvP',
        'uhc': '🍎 UHC',
        'soup': '🍲 Soup'
    };
    
    let html = '<h2 class="section-title">Ladder Performance</h2>';
    html += '<div class="ladder-grid">';
    
    let hasAnyData = false;
    
    ladders.forEach(function(ladder) {
        // Safely get data with fallbacks
        const elo = (player.ladderRatings && player.ladderRatings[ladder]) ? player.ladderRatings[ladder] : 0;
        const wins = (player.ladderWins && player.ladderWins[ladder]) ? player.ladderWins[ladder] : 0;
        const losses = (player.ladderLosses && player.ladderLosses[ladder]) ? player.ladderLosses[ladder] : 0;
        const winStreak = (player.ladderWinStreaks && player.ladderWinStreaks[ladder]) ? player.ladderWinStreaks[ladder] : 0;
        const bestStreak = (player.ladderBestWinStreaks && player.ladderBestWinStreaks[ladder]) ? player.ladderBestWinStreaks[ladder] : 0;
        
        // Only show ladder if it has data
        if (elo > 0 || wins > 0 || losses > 0) {
            hasAnyData = true;
            
            const wlRatio = losses > 0 ? (wins / losses).toFixed(2) : wins.toString();
            const winRate = (wins + losses) > 0 ? ((wins / (wins + losses)) * 100).toFixed(1) : '0';
            
            html += `
                <div class="ladder-card">
                    <div class="ladder-title">${ladderNames[ladder] || ladder}</div>
                    <div class="ladder-elo">${elo}</div>
                    <div class="ladder-details">
                        <div class="detail-item">
                            <span class="detail-label">Wins</span>
                            <span class="detail-value">${wins}</span>
                        </div>
                        <div class="detail-item">
                            <span class="detail-label">Losses</span>
                            <span class="detail-value">${losses}</span>
                        </div>
                        <div class="detail-item">
                            <span class="detail-label">W/L Ratio</span>
                            <span class="detail-value">${wlRatio}</span>
                        </div>
                        <div class="detail-item">
                            <span class="detail-label">Win Rate</span>
                            <span class="detail-value">${winRate}%</span>
                        </div>
                        <div class="detail-item">
                            <span class="detail-label">Win Streak</span>
                            <span class="detail-value">${winStreak}</span>
                        </div>
                        <div class="detail-item">
                            <span class="detail-label">Best Streak</span>
                            <span class="detail-value">${bestStreak}</span>
                        </div>
                    </div>
                </div>
            `;
        }
    });
    
    if (!hasAnyData) {
        html += `
            <div class="no-ladder-data">
                <h3>🎯 No Ladder Data</h3>
                <p>This player hasn't participated in any ranked matches yet.</p>
            </div>
        `;
    }
    
    html += '</div>';
    container.innerHTML = html;
    
    console.log('✅ Ladder stats displayed');
}

// Copy UUID function
function copyUUID() {
    console.log('📋 Copying UUID...');
    
    if (!currentPlayer) {
        alert('No player data available');
        return;
    }
    
    if (navigator.clipboard) {
        navigator.clipboard.writeText(currentPlayer.uuid).then(function() {
            const button = event.target;
            const originalText = button.textContent;
            button.textContent = '✅ Copied!';
            
            setTimeout(function() {
                button.textContent = originalText;
            }, 2000);
        }).catch(function() {
            // Fallback
            prompt('Copy this UUID:', currentPlayer.uuid);
        });
    } else {
        // Fallback for older browsers
        prompt('Copy this UUID:', currentPlayer.uuid);
    }
}

// Simple search function
function quickSearch() {
    const input = document.getElementById('nav-search-input');
    if (!input) return;
    
    const query = input.value.trim();
    
    if (query.length < 2) {
        alert('Please enter at least 2 characters');
        return;
    }
    
    console.log('🔍 Searching for:', query);
    
    fetch('http://localhost:3000/api/search/' + encodeURIComponent(query))
        .then(function(response) {
            return response.json();
        })
        .then(function(results) {
            console.log('📊 Search results:', results);
            
            if (results.length > 0) {
                window.location.href = 'player.html?uuid=' + results[0].uuid;
            } else {
                alert('No players found matching "' + query + '"');
            }
        })
        .catch(function(error) {
            console.error('❌ Search error:', error);
            alert('Search failed. Please try again.');
        });
}

// Initialize search when page loads
document.addEventListener('DOMContentLoaded', function() {
    const searchInput = document.getElementById('nav-search-input');
    if (searchInput) {
        searchInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                quickSearch();
            }
        });
    }
});

console.log('📄 Player.js setup complete');