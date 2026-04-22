require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
let mongod = null;

const os = require('os');

// Helper to get local IP address
const getLocalIP = () => {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return 'localhost';
};

const LOCAL_IP = getLocalIP();

const app = express();
const PORT = process.env.PORT || 4000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/himal_fyp';

const ALLOWED_ORIGINS = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  `http://${LOCAL_IP}:5173`,
  process.env.CLIENT_URL
].filter(Boolean);

app.use(cors({ 
  origin: (origin, callback) => {
    // Dynamic match for dev IP ranges (useful for mobile testing)
    if (!origin || ALLOWED_ORIGINS.includes(origin) || origin.includes('192.168.')) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true 
}));
app.use(express.json());

const http = require('http');
const { Server } = require('socket.io');

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: ALLOWED_ORIGINS,
    methods: ["GET", "POST", "PUT", "DELETE"]
  }
});

// Expose io to routes
app.set('io', io);

io.on('connection', (socket) => {
  console.log('A client connected via WebSocket:', socket.id);
  
  // Clients can join a room specific to a department
  socket.on('join_department', (depId) => {
    socket.join(`dept_${depId}`);
    console.log(`Socket ${socket.id} joined department room: ${depId}`);
  });

  // Clients can join an org-wide room
  socket.on('join_org', (orgId) => {
    socket.join(`org_${orgId}`);
    console.log(`Socket ${socket.id} joined org room: ${orgId}`);
  });

  // Clients can track their specific token
  socket.on('track_token', (tokenId) => {
    socket.join(`token_${tokenId}`);
    console.log(`Socket ${socket.id} tracking token: ${tokenId}`);
  });


  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

    // --- Database Connection (Strict Industry Standard: Atlas Only) ---
    (async () => {
      try {
        console.log('📡 Connecting to MongoDB Atlas...');
        await mongoose.connect(MONGO_URI);
        console.log('✅ Successfully connected to MongoDB Atlas (Production)');
        setupRoutes(app, server);
      } catch (err) {
        console.error('❌ MongoDB Startup Error:', err);
        process.exit(1); 
      }
    })();

    function setupRoutes(app, server) {
      if (app._routes_initialized) return;
      app._routes_initialized = true;

      // Routes
      app.use('/api/auth', require('./routes/auth'));
      app.use('/api/oauth', require('./routes/oauth'));
      app.use('/api/admin', require('./routes/admin'));
      app.use('/api/organizations', require('./routes/organizations'));
      app.use('/api/Organizations', require('./routes/organizations')); // Support both for safety
      app.use('/api/tokens', require('./routes/tokens'));
      app.use('/api/ai', require('./routes/ai'));
      app.use('/api/uploads', require('./routes/uploads'));

      const path = require('path');
      app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
      app.use(require('./middleware/errorHandler'));

      server.listen(PORT, '0.0.0.0', () => {
        console.log(`🚀 Sajilo Pālo API LIVE on http://${LOCAL_IP}:${PORT}`);
        console.log(`📡 Network Access: http://${LOCAL_IP}:5173 (for mobile testing)`);
      });
    }

app.get('/', (req, res) => {
  res.send('API OK with Socket.IO');
});

app.get('/api/auth/health', (req, res) => {
  res.json({ ok: true, message: 'Auth API healthy' });
});