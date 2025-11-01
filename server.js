// server.js
const express = require('express');
const cors = require('cors');
const app = express();
let isPaused = false; // 👈 New variable
const PORT = 4000;

app.use(cors());
app.use(express.json());

// --- In-memory data (no database) ---
let queue = [];         // list of waiting customers
let current = null;     // who is being served
let nextNumber = 1;     // next available number
const WAIT_LIMIT = 5 * 60 * 1000; // 5 minutes in ms

// --- Helper function to remove expired queue items ---
function cleanExpired() {
  const now = Date.now();
  const before = queue.length;
  queue = queue.filter(q => now - q.createdAt < WAIT_LIMIT);
  const removed = before - queue.length;
  if (removed > 0) console.log(`Auto-removed ${removed} expired queue(s)`);
}

// --- Add customer to queue ---
app.post('/add', (req, res) => {
  cleanExpired();

  if (isPaused) {
    return res.json({ message: 'Queue is currently paused. Please wait.' });
  }

  const newEntry = { number: nextNumber++, createdAt: Date.now() };
  queue.push(newEntry);
  res.json({ message: 'Added to queue', queueNumber: newEntry.number });
});

// --- Pause the queue ---
app.post('/pause', (req, res) => {
  isPaused = true;
  res.json({ message: 'Queue paused successfully' });
});

// --- Resume the queue ---
app.post('/resume', (req, res) => {
  isPaused = false;
  res.json({ message: 'Queue resumed successfully' });
});



// --- Get queue list ---
app.get('/list', (req, res) => {
  cleanExpired();
  res.json({
    current,
    queue: queue.map(q => q.number)
  });
});

// --- Move to next customer ---
app.post('/next', (req, res) => {
  cleanExpired();

  if (queue.length === 0) {
    current = null;
    return res.json({ message: 'No one in queue' });
  }

  current = queue.shift();
  res.json({ message: `Now serving #${current.number}`, current });
});

// --- Reset queue manually ---
app.post('/reset', (req, res) => {
  queue = [];
  current = null;
  nextNumber = 1;
  res.json({ message: 'Queue reset successfully' });
});

app.get('/list', (req, res) => {
  cleanExpired();
  res.json({
    current,
    queue: queue.map(q => q.number),
    paused: isPaused
  });
});

app.get('/resume', (req, res) => {
  isPaused = false;
  res.json({ message: 'Queue resumed successfully (via GET)' });
});

app.get('/pause', (req, res) => {
  isPaused = true;
  res.json({ message: 'Queue paused successfully (via GET)' });
});

app.listen(PORT, () => {
  console.log(`✅ Queue system running on http://localhost:${PORT}`);
});
