// Simple Leaderboards JavaScript - Debug Version
console.log('🏆 Leaderboards JS loaded successfully');

// Test that this file is loading
window.addEventListener('load', function() {
    console.log('🚀 Leaderboards page loaded - starting initialization');
    
    // Test basic functionality
    testAPI();
    setupTabs();
    setupSearch();
});

// Test API connection
function testAPI() {
    console.log('🧪 Testing API connection...');
    
    fetch('http://localhost:3000/api/leaderboard/no-debuff')
        .then(function(response) {
            console.log('📡 API Response:', response.status);
            return response.json();
        })
        .then(function(data) {
            console.log('✅ API Test Success - got', data.length, 'players');
            loadLeaderboard('no-debuff');
        })
        .catch(function(error) {
            console.error('❌ API Test Failed:', error);
            showError('Cannot connect to server');
        });
}

// Load leaderboard data
function loadLeaderboard(ladder) {
    console.log('📊 Loading leaderboard for:', ladder);
    
    // Show loading
    updateStats(0, 0, 0);
    showTableLoading();
    
    // Fetch data
    fetch('http://localhost:3000/api/leaderboard/' + ladder + '?limit=20')
        .then(function(response) {
            console.log('📡 Response status:', response.status);
            if (!response.ok) {
                throw new Error('HTTP ' + response.status);
            }
            return response.json();
        })
        .then(function(players) {
            console.log('✅ Got', players.length, 'players for', ladder);
            
            // Update page
            updateStats(players.length, countActive(players), getAvgElo(players));
            updateTable(players);
        })
        .catch(function(error) {
            console.error('❌ Load error:', error);
            showError(error.message);
        });
}

// Setup ladder tabs
function setupTabs() {
    console.log('🎯 Setting up tabs...');
    
    var tabs = document.querySelectorAll('.ladder-tab');
    console.log('Found', tabs.length, 'tabs');
    
    tabs.forEach(function(tab) {
        tab.addEventListener('click', function() {
            var ladder = this.getAttribute('data-ladder');
            console.log('👆 Tab clicked:', ladder);
            
            // Update active state
            tabs.forEach(function(t) { t.classList.remove('active'); });
            this.classList.add('active');
            
            // Load data
            loadLeaderboard(ladder);
        });
    });
}

// Update statistics
function updateStats(total, active, avgElo) {
    console.log('📊 Updating stats:', total, active, avgElo);
    
    var totalEl = document.getElementById('total-players');
    var activeEl = document.getElementById('active-players');
    var eloEl = document.getElementById('avg-elo');
    
    if (totalEl) totalEl.textContent = total.toLocaleString();
    if (activeEl) activeEl.textContent = active.toLocaleString();
    if (eloEl) eloEl.textContent = avgElo.toLocaleString();
}

// Update table
function updateTable(players) {
    console.log('📋 Updating table with', players.length, 'players');
    
    var tbody = document.getElementById('table-body');
    if (!tbody) {
        console.error('❌ Table body not found');
        return;
    }
    
    var html = '';
    
    for (var i = 0; i < players.length; i++) {
        var player = players[i];
        var rank = i + 1;
        var wins = player.wins || 0;
        var losses = player.losses || 0;
        var elo = player.elo || 0;
        var total = wins + losses;
        var winrate = total > 0 ? Math.round((wins / total) * 100) : 0;
        
        html += '<div class="table-row" onclick="goToPlayer(\'' + player.uuid + '\')">';
        html += '  <div class="row-rank">' + rank + '</div>';
        html += '  <div class="row-player">';
        html += '    <div class="player-avatar">';
        html += '      <img src="https://crafatar.com/avatars/' + player.uuid + '?size=35&overlay" alt="' + player.username + '">';
        html += '    </div>';
        html += '    <span class="player-name">' + (player.username || 'Unknown') + '</span>';
        html += '  </div>';
        html += '  <div class="row-elo">' + elo.toLocaleString() + '</div>';
        html += '  <div class="row-wins">' + wins + '</div>';
        html += '  <div class="row-losses">' + losses + '</div>';
        html += '  <div class="row-winrate">' + winrate + '%</div>';
        html += '</div>';
    }
    
    tbody.innerHTML = html;
    console.log('✅ Table updated');
}

// Helper functions
function countActive(players) {
    var weekAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
    var count = 0;
    for (var i = 0; i < players.length; i++) {
        if (players[i].lastSeen && players[i].lastSeen >= weekAgo) {
            count++;
        }
    }
    return count;
}

function getAvgElo(players) {
    if (players.length === 0) return 0;
    var total = 0;
    for (var i = 0; i < players.length; i++) {
        total += players[i].elo || 0;
    }
    return Math.round(total / players.length);
}

function showTableLoading() {
    var tbody = document.getElementById('table-body');
    if (tbody) {
        tbody.innerHTML = '<div class="loading-message"><div class="loading-spinner"></div><span>Loading rankings...</span></div>';
    }
}

function showError(message) {
    var tbody = document.getElementById('table-body');
    if (tbody) {
        tbody.innerHTML = '<div class="loading-message"><span>❌ Error: ' + message + '</span></div>';
    }
}

function goToPlayer(uuid) {
    console.log('👤 Going to player:', uuid);
    window.location.href = 'player.html?uuid=' + uuid;
}

// Search functionality
function setupSearch() {
    var input = document.getElementById('nav-search-input');
    if (input) {
        input.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                quickSearch();
            }
        });
    }
}

function quickSearch() {
    var input = document.getElementById('nav-search-input');
    if (!input) return;
    
    var query = input.value.trim();
    if (query.length < 2) {
        alert('Please enter at least 2 characters');
        return;
    }
    
    fetch('http://localhost:3000/api/search/' + encodeURIComponent(query))
        .then(function(response) { return response.json(); })
        .then(function(results) {
            if (results.length > 0) {
                window.location.href = 'player.html?uuid=' + results[0].uuid;
            } else {
                alert('No players found matching "' + query + '"');
            }
        })
        .catch(function(error) {
            alert('Search failed');
        });
}

console.log('🏆 Leaderboards JS setup complete');