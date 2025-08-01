// Load environment variables
require('dotenv').config();

const express = require('express');
const { MongoClient } = require('mongodb');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

// Enable CORS for your website
app.use(cors({
  origin: process.env.CORS_ORIGIN || '*'
}));
app.use(express.json());

// MongoDB configuration from environment variables
const MONGODB_URI = process.env.MONGODB_URI;
const DATABASE_NAME = process.env.DATABASE_NAME || 'kasumi-server';
const COLLECTION_NAME = process.env.COLLECTION_NAME || 'practice-players';

let db;

// Connect to MongoDB
MongoClient.connect(MONGODB_URI)
  .then(client => {
    console.log('✅ Connected to MongoDB Atlas');
    console.log(`📊 Database: ${DATABASE_NAME}`);
    console.log(`📋 Collection: ${COLLECTION_NAME}`);
    db = client.db(DATABASE_NAME);
    
    // Test the connection by counting documents
    db.collection(COLLECTION_NAME).countDocuments()
      .then(count => console.log(`👥 Found ${count} players in database`))
      .catch(err => console.error('❌ Error testing connection:', err));
  })
  .catch(error => {
    console.error('❌ MongoDB connection error:', error);
    process.exit(1);
  });

// Get leaderboard for specific ladder type
app.get('/api/leaderboard/:ladderType', async (req, res) => {
  try {
    const { ladderType } = req.params;
    const limit = parseInt(req.query.limit) || 10;
    
    console.log(`🏆 Fetching ${ladderType} leaderboard (limit: ${limit})`);
    
    // Build the sort object dynamically based on ladder type
    const sortField = `ladderRatings.${ladderType}`;
    const sortObj = {};
    sortObj[sortField] = -1; // Sort by ELO descending
    
    // Build the match object to filter players who have played this ladder
    const matchObj = {};
    matchObj[sortField] = { $exists: true, $gt: 0 };
    
    const players = await db.collection(COLLECTION_NAME).find(matchObj)
      .sort(sortObj)
      .limit(limit)
      .toArray();
    
    console.log(`📊 Found ${players.length} players for ${ladderType}`);
    
    // Transform data for frontend
    const leaderboard = players.map((player, index) => {
      const elo = player.ladderRatings?.[ladderType] || 0;
      const wins = player.ladderWins?.[ladderType] || 0;
      const losses = player.ladderLosses?.[ladderType] || 0;
      const winStreak = player.ladderWinStreaks?.[ladderType] || 0;
      const bestStreak = player.ladderBestWinStreaks?.[ladderType] || 0;
      
      return {
        rank: index + 1,
        uuid: player.uuid,
        username: player.username || `Player_${player.uuid.slice(0, 8)}`,
        elo: elo,
        wins: wins,
        losses: losses,
        wlRatio: losses > 0 ? (wins / losses).toFixed(2) : wins.toString(),
        winStreak: winStreak,
        bestStreak: bestStreak,
        totalKills: player.totalKills || 0,
        totalDeaths: player.totalDeaths || 0,
        lastSeen: player.lastSeen
      };
    });
    
    res.json(leaderboard);
  } catch (error) {
    console.error('❌ Error fetching leaderboard:', error);
    res.status(500).json({ error: 'Failed to fetch leaderboard' });
  }
});

// Get overall server statistics
app.get('/api/stats', async (req, res) => {
  try {
    console.log('📈 Fetching server statistics');
    
    const totalPlayers = await db.collection(COLLECTION_NAME).countDocuments();
    
    // Count active players (played in last 7 days)
    const weekAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
    const activePlayers = await db.collection(COLLECTION_NAME).countDocuments({
      lastSeen: { $gte: weekAgo }
    });
    
    // Calculate total matches (sum of all wins and losses)
    const matchStats = await db.collection(COLLECTION_NAME).aggregate([
      {
        $project: {
          totalWins: { 
            $add: [
              { $ifNull: ['$ladderWins.no-debuff', 0] },
              { $ifNull: ['$ladderWins.combo', 0] },
              { $ifNull: ['$ladderWins.pot', 0] },
              { $ifNull: ['$ladderWins.uhc', 0] },
              { $ifNull: ['$ladderWins.soup', 0] }
            ]
          },
          totalLosses: {
            $add: [
              { $ifNull: ['$ladderLosses.no-debuff', 0] },
              { $ifNull: ['$ladderLosses.combo', 0] },
              { $ifNull: ['$ladderLosses.pot', 0] },
              { $ifNull: ['$ladderLosses.uhc', 0] },
              { $ifNull: ['$ladderLosses.soup', 0] }
            ]
          },
          totalKills: '$totalKills'
        }
      },
      {
        $group: {
          _id: null,
          totalMatches: { $sum: { $add: ['$totalWins', '$totalLosses'] } },
          totalKills: { $sum: '$totalKills' }
        }
      }
    ]).toArray();
    
    const stats = matchStats[0] || { totalMatches: 0, totalKills: 0 };
    
    const response = {
      totalPlayers: totalPlayers,
      activePlayers: activePlayers,
      totalMatches: stats.totalMatches,
      totalKills: stats.totalKills,
      serverUptime: 99.8, // You can calculate this from your server logs
      averagePing: 12 // You can get this from your server monitoring
    };
    
    console.log('📊 Server stats:', response);
    res.json(response);
  } catch (error) {
    console.error('❌ Error fetching stats:', error);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

// Get player profile by UUID
app.get('/api/player/:uuid', async (req, res) => {
  try {
    const { uuid } = req.params;
    console.log(`👤 Fetching player: ${uuid}`);
    
    const player = await db.collection(COLLECTION_NAME).findOne({ uuid: uuid });
    
    if (!player) {
      console.log('❌ Player not found');
      return res.status(404).json({ error: 'Player not found' });
    }
    
    // Calculate overall stats
    const ladders = ['no-debuff', 'combo', 'pot', 'uhc', 'soup'];
    let overallStats = {
      totalWins: 0,
      totalLosses: 0,
      highestElo: 0,
      bestLadder: 'no-debuff'
    };
    
    ladders.forEach(ladder => {
      const wins = player.ladderWins?.[ladder] || 0;
      const losses = player.ladderLosses?.[ladder] || 0;
      const elo = player.ladderRatings?.[ladder] || 0;
      
      overallStats.totalWins += wins;
      overallStats.totalLosses += losses;
      
      if (elo > overallStats.highestElo) {
        overallStats.highestElo = elo;
        overallStats.bestLadder = ladder;
      }
    });
    
    res.json({
      ...player,
      overallStats
    });
  } catch (error) {
    console.error('❌ Error fetching player:', error);
    res.status(500).json({ error: 'Failed to fetch player' });
  }
});

// Search players by username
app.get('/api/search/:query', async (req, res) => {
  try {
    const { query } = req.params;
    console.log(`🔍 Searching for players: ${query}`);
    
    // Search for players whose username contains the query (case-insensitive)
    const players = await db.collection(COLLECTION_NAME).find({
      username: { $regex: query, $options: 'i' }
    }).limit(10).toArray();
    
    console.log(`📊 Found ${players.length} players matching "${query}"`);
    
    // Transform data for frontend
    const results = players.map(player => {
      // Calculate highest ELO across all ladders
      const ladders = ['no-debuff', 'combo', 'pot', 'uhc', 'soup'];
      let highestElo = 0;
      let bestLadder = 'no-debuff';
      
      ladders.forEach(ladder => {
        const elo = player.ladderRatings?.[ladder] || 0;
        if (elo > highestElo) {
          highestElo = elo;
          bestLadder = ladder;
        }
      });
      
      return {
        uuid: player.uuid,
        username: player.username || `Player_${player.uuid.slice(0, 8)}`,
        highestElo: highestElo,
        bestLadder: bestLadder,
        totalKills: player.totalKills || 0,
        totalDeaths: player.totalDeaths || 0,
        lastSeen: player.lastSeen,
        // Include ladder-specific data
        ladderRatings: player.ladderRatings || {},
        ladderWins: player.ladderWins || {},
        ladderLosses: player.ladderLosses || {}
      };
    });
    
    res.json(results);
  } catch (error) {
    console.error('❌ Error searching players:', error);
    res.status(500).json({ error: 'Failed to search players' });
  }
});

// Get available ladder types
app.get('/api/ladders', (req, res) => {
  const ladders = [
    { id: 'no-debuff', name: 'NoDebuff', icon: '🍯' },
    { id: 'combo', name: 'Combo', icon: '⚔️' },
    { id: 'pot', name: 'Pot PvP', icon: '🧪' },
    { id: 'uhc', name: 'UHC', icon: '🍎' },
    { id: 'soup', name: 'Soup', icon: '🍲' }
  ];
  
  console.log('🎮 Sending available ladders');
  res.json(ladders);
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    timestamp: new Date().toISOString(),
    database: DATABASE_NAME,
    collection: COLLECTION_NAME
  });
});

// Start server
app.listen(PORT, () => {
  console.log('🚀 PracticePvP API Server Started');
  console.log(`🌐 Server running on port ${PORT}`);
  console.log(`📍 API Base URL: http://localhost:${PORT}/api`);
  console.log('');
  console.log('📚 Available endpoints:');
  console.log(`   GET /api/health`);
  console.log(`   GET /api/stats`);
  console.log(`   GET /api/ladders`);
  console.log(`   GET /api/leaderboard/:ladderType`);
  console.log(`   GET /api/player/:uuid`);
  console.log(`   GET /api/search/:query`);
  console.log('');
  console.log('🔧 Environment:');
  console.log(`   NODE_ENV: ${process.env.NODE_ENV}`);
  console.log(`   Database: ${DATABASE_NAME}`);
  console.log(`   Collection: ${COLLECTION_NAME}`);
});