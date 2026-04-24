import express from 'express';
import { createServer as createViteServer } from 'vite';
import { createServer } from 'http';
import { Server } from 'socket.io';
import path from 'path';

async function startServer() {
  const app = express();
  const server = createServer(app);
  
  // Setup Socket.IO for real-time device orientation communication
  const io = new Server(server, { cors: { origin: '*' } });
  
  io.on('connection', (socket) => {
    socket.on('join-room', (roomId: string, role: 'display' | 'controller') => {
      socket.join(roomId);
      if (role === 'controller') {
        socket.to(roomId).emit('controller-connected');
      }
      console.log(`${role} joined room ${roomId}`);
    });
    
    socket.on('orientation-data', (roomId: string, data: any) => {
      // Forward the tilt data from the phone to the display
      socket.to(roomId).emit('orientation-update', data);
    });

    socket.on('sync-action', (roomId: string, action: any) => {
      // Forward generic actions (start, pause, settings change)
      socket.to(roomId).emit('sync-action', action);
    });

    socket.on('disconnect', () => {
      console.log('user disconnected');
    });
  });

  const PORT = 3000;

  // Vite middleware FIRST for API routes (if any)
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  // Vite middleware for development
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

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
