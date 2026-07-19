import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { rateLimit } from 'express-rate-limit';
import apiRouter from './src/controllers/api.ts';
import { verifySocketToken } from './src/middleware/qrAuth.ts';

const app = express();
app.set('trust proxy', 1); // Enable proxy trust for accurate client IP identification in express-rate-limit
const httpServer = createServer(app);
const PORT = 3000;

// 1. Rate Limiting (Prevent API Flooding / Fake Orders in Myanmar SMEs)
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per window
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again after 15 minutes.' },
});

// Apply rate limiting to customer checkout endpoints
app.use('/api/customer/order', apiLimiter);

app.use(express.json());

// Enable simple CORS headers for dev convenience
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS, PUT, PATCH, DELETE');
  res.setHeader('Access-Control-Allow-Headers', 'X-Requested-With,content-type,Authorization,x-table-token');
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

// Setup Socket.io Server
const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

// Attach io instance to express app so controllers can trigger real-time events
app.set('io', io);

// 2. Real-time WebSocket Room Handlers (Socket.io)
io.on('connection', (socket) => {
  console.log(`Socket Client Connected: ${socket.id}`);

  // Customer joins a specific table room via scanned Table QR Token
  socket.on('JOIN_TABLE', (data) => {
    const { token } = data;
    if (!token) {
      socket.emit('ERROR', { message: 'Authentication token is required.' });
      return;
    }

    const decoded = verifySocketToken(token);
    if (!decoded) {
      socket.emit('ERROR', { message: 'Session expired or invalid. Please scan again.' });
      return;
    }

    const { tableId, branchId, tableNumber, tenantId } = decoded;
    
    // Join Rooms
    const tableRoom = `table:${tableId}`;
    const branchRoom = `branch:${branchId}`;
    
    socket.join(tableRoom);
    socket.join(branchRoom); // Also join general branch room for menu updates

    // Keep track of table details on the socket session
    (socket as any).tableId = tableId;
    (socket as any).branchId = branchId;
    (socket as any).tableNumber = tableNumber;

    console.log(`Socket ${socket.id} joined Table Room: ${tableRoom} & Branch Room: ${branchRoom}`);
    
    // Broadcast to other users on the table that a new friend joined
    socket.to(tableRoom).emit('USER_JOINED', { socketId: socket.id });
  });

  // Multi-User Shared Cart synchronization
  socket.on('UPDATE_CART', (data) => {
    const tableId = (socket as any).tableId;
    if (tableId) {
      // Broadcast updated cart items to ALL other clients seated at the same table
      socket.to(`table:${tableId}`).emit('SYNC_CART', {
        items: data.items,
        updatedBy: socket.id,
      });
    }
  });

  // Waiter Summon Request
  socket.on('SUMMON_WAITER', (data) => {
    const branchId = (socket as any).branchId;
    const tableNumber = (socket as any).tableNumber;
    const { requestType } = data; // "Need Tissue", "Refill Tea", "Request Bill", "Call Waiter"

    if (branchId && tableNumber) {
      // Broadcast waiter alert immediately to KDS/Cashier screens in this branch
      io.to(`branch:${branchId}`).emit('WAITER_ALERT', {
        tableNumber,
        requestType,
        time: new Date().toLocaleTimeString(),
      });
    }
  });

  // Staff/KDS registration
  socket.on('REGISTER_STAFF', (data) => {
    const { branchId } = data;
    if (branchId) {
      socket.join(`branch:${branchId}`);
      console.log(`Staff socket ${socket.id} joined Branch Room: branch:${branchId}`);
    }
  });

  socket.on('disconnect', () => {
    console.log(`Socket Client Disconnected: ${socket.id}`);
  });
});

// 3. API Router Mount
app.use('/api', apiRouter);

// 4. Vite Dev Middleware & Client Asset Serving Setup
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`[OK] SaaS Server listening at http://localhost:${PORT}`);
  });
}

startServer();
