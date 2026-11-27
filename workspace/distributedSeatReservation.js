/**
 * Distributed Seat Reservation System
 * Prevents race conditions when booking the last airline seat
 * Uses Redis atomic operations + distributed locking
 */

const redis = require('redis');
const { v4: uuidv4 } = require('uuid');

class DistributedSeatReservation {
  constructor(redisUrl = 'redis://localhost:6379') {
    this.client = redis.createClient({ url: redisUrl });
    this.client.on('error', (err) => console.error('Redis Client Error', err));
    this.isConnected = false;
    
    // Lua script for atomic seat reservation
    this.reserveSeatScript = `\n      local flightKey = KEYS[1]\n      local lockKey = KEYS[2]\n      local lockValue = ARGV[1]\n      local lockTTL = tonumber(ARGV[2])\n      local seatCountKey = flightKey .. ':seats'\n      local bookedKey = flightKey .. ':booked'\n      
      -- Try to acquire distributed lock\n      local lockAcquired = redis.call('SET', lockKey, lockValue, 'NX', 'EX', lockTTL)\n      if not lockAcquired then\n        return {0, 'LOCK_FAILED', 'Could not acquire lock'}\n      end\n      
      -- Atomic check and decrement\n      local available = tonumber(redis.call('GET', seatCountKey) or '0')\n      if available <= 0 then\n        redis.call('DEL', lockKey)\n        return {0, 'NO_SEATS', 'No seats available'}\n      end\n      
      -- Reserve the seat\n      local newCount = redis.call('DECR', seatCountKey)\n      local bookingId = redis.call('INCR', flightKey .. ':booking_counter')\n      local bookingRef = 'BK' .. bookingId\n      
      -- Record booking details\n      local bookingData = cjson.encode({\n        bookingRef = bookingRef,\n        flightId = string.match(flightKey, 'flight:(.+)'),\n        timestamp = ARGV[3],\n        seatNumber = newCount + 1\n      })\n      redis.call('HSET', bookedKey, bookingRef, bookingData)\n      redis.call('SADD', flightKey .. ':bookings', bookingRef)\n      
      -- Release lock\n      redis.call('DEL', lockKey)\n      
      return {1, 'SUCCESS', bookingRef, newCount}\n    `;
    
    // Lua script for atomic seat release (cancellation)
    this.releaseSeatScript = `\n      local flightKey = KEYS[1]\n      local lockKey = KEYS[2]\n      local lockValue = ARGV[1]\n      local lockTTL = tonumber(ARGV[2])\n      local bookingRef = ARGV[3]\n      local seatCountKey = flightKey .. ':seats'\n      local bookedKey = flightKey .. ':booked'\n      
      local lockAcquired = redis.call('SET', lockKey, lockValue, 'NX', 'EX', lockTTL)\n      if not lockAcquired then\n        return {0, 'LOCK_FAILED'}\n      end\n      
      local bookingData = redis.call('HGET', bookedKey, bookingRef)\n      if not bookingData then\n        redis.call('DEL', lockKey)\n        return {0, 'BOOKING_NOT_FOUND'}\n      end\n      
      redis.call('INCR', seatCountKey)\n      redis.call('HDEL', bookedKey, bookingRef)\n      redis.call('SREM', flightKey .. ':bookings', bookingRef)\n      redis.call('DEL', lockKey)\n      
      return {1, 'SUCCESS'}\n    `;
  }

  async connect() {
    if (!this.isConnected) {
      await this.client.connect();
      this.isConnected = true;
      
      // Register Lua scripts
      this.reserveSeatSha = await this.client.scriptLoad(this.reserveSeatScript);
      this.releaseSeatSha = await this.client.scriptLoad(this.releaseSeatScript);
    }
  }

  async disconnect() {
    if (this.isConnected) {
      await this.client.quit();
      this.isConnected = false;
    }
  }

  /**
   * Initialize flight with seat count
   * @param {string} flightId - Unique flight identifier
   * @param {number} totalSeats - Total available seats
   */
  async initializeFlight(flightId, totalSeats) {
    const flightKey = `flight:${flightId}`;
    const seatCountKey = `${flightKey}:seats`;
    
    // Use SETNX to only initialize if not exists
    const initialized = await this.client.setNX(seatCountKey, totalSeats.toString());
    if (initialized) {
      await this.client.expire(seatCountKey, 86400 * 30); // 30 days TTL
      console.log(`Flight ${flightId} initialized with ${totalSeats} seats`);
    }
    return initialized;
  }

  /**
   * Reserve a seat atomically with distributed lock
   * @param {string} flightId - Flight identifier
   * @param {Object} passengerData - Passenger information
   * @param {Object} options - Reservation options
   * @returns {Object} Reservation result
   */
  async reserveSeat(flightId, passengerData, options = {}) {
    await this.connect();
    
    const flightKey = `flight:${flightId}`;
    const lockKey = `${flightKey}:lock`;
    const lockValue = uuidv4();
    const lockTTL = options.lockTTL || 10; // 10 seconds default
    const timestamp = new Date().toISOString();
    
    const maxRetries = options.maxRetries || 3;
    const retryDelay = options.retryDelay || 50; // ms
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        const result = await this.client.evalSha(
          this.reserveSeatSha,
          {
            keys: [flightKey, lockKey],
            arguments: [lockValue, lockTTL.toString(), timestamp]
          }
        );
        
        const [success, status, ...data] = result;
        
        if (success === 1) {
          const [bookingRef, remainingSeats] = data;
          return {
            success: true,
            bookingRef,
            remainingSeats: parseInt(remainingSeats),
            flightId,
            passengerData,
            timestamp,
            status: 'CONFIRMED'
          };
        }
        
        if (status === 'NO_SEATS') {
          return {
            success: false,
            error: 'NO_SEATS_AVAILABLE',
            message: 'No seats available on this flight',
            flightId
          };
        }
        
        // Lock failed, retry after delay
        if (attempt < maxRetries) {
          await new Promise(resolve => setTimeout(resolve, retryDelay * attempt));
          continue;
        }
        
        return {
          success: false,
          error: 'LOCK_CONTENTION',
          message: 'High contention, please try again',
          flightId
        };
        
      } catch (error) {
        // Script might have been flushed, reload and retry
        if (error.message.includes('NOSCRIPT')) {
          this.reserveSeatSha = await this.client.scriptLoad(this.reserveSeatScript);
          if (attempt < maxRetries) continue;
        }
        
        if (attempt === maxRetries) {
          throw error;
        }
        await new Promise(resolve => setTimeout(resolve, retryDelay * attempt));
      }
    }
  }

  /**
   * Cancel a reservation atomically
   * @param {string} flightId - Flight identifier
   * @param {string} bookingRef - Booking reference to cancel
   * @returns {Object} Cancellation result
   */
  async cancelReservation(flightId, bookingRef) {
    await this.connect();
    
    const flightKey = `flight:${flightId}`;
    const lockKey = `${flightKey}:lock`;
    const lockValue = uuidv4();
    const lockTTL = 10;
    
    const result = await this.client.evalSha(
      this.releaseSeatSha,
      {
        keys: [flightKey, lockKey],
        arguments: [lockValue, lockTTL.toString(), bookingRef]
      }
    );
    
    const [success, status] = result;
    
    if (success === 1) {
      return { success: true, message: 'Reservation cancelled successfully' };
    }
    
    return { success: false, error: status };
  }

  /**
   * Get current seat availability
   * @param {string} flightId - Flight identifier
   * @returns {Object} Availability info
   */
  async getAvailability(flightId) {
    await this.connect();
    
    const flightKey = `flight:${flightId}`;
    const seatCountKey = `${flightKey}:seats`;
    const bookedKey = `${flightKey}:booked`;
    
    const [available, bookings] = await Promise.all([
      this.client.get(seatCountKey),
      this.client.hGetAll(bookedKey)
    ]);
    
    return {
      flightId,
      availableSeats: parseInt(available) || 0,
      totalBookings: Object.keys(bookings).length,
      bookings: Object.entries(bookings).map(([ref, data]) => ({
        bookingRef: ref,
        ...JSON.parse(data)
      }))
    };
  }

  /**
   * Health check
   */
  async healthCheck() {
    try {
      await this.connect();
      await this.client.ping();
      return { status: 'healthy', redis: 'connected' };
    } catch (error) {
      return { status: 'unhealthy', error: error.message };
    }
  }
}

// Express.js Middleware for seat reservation
const createSeatReservationMiddleware = (reservationService) => {
  return async (req, res, next) => {
    // Attach reservation service to request
    req.seatReservation = reservationService;
    next();
  };
};

// Express.js Route Handlers
const createSeatReservationRoutes = (reservationService) => {
  const router = require('express').Router();
  
  // Reserve a seat
  router.post('/flights/:flightId/reserve', async (req, res) => {
    try {
      const { flightId } = req.params;
      const { passengerData, options } = req.body;
      
      if (!passengerData || !passengerData.name || !passengerData.email) {
        return res.status(400).json({
          error: 'VALIDATION_ERROR',
          message: 'Passenger data (name, email) is required'
        });
      }
      
      const result = await reservationService.reserveSeat(flightId, passengerData, options);
      
      if (result.success) {
        res.status(201).json(result);
      } else {
        const statusCode = result.error === 'NO_SEATS_AVAILABLE' ? 409 : 503;
        res.status(statusCode).json(result);
      }
    } catch (error) {
      console.error('Reservation error:', error);
      res.status(500).json({ error: 'INTERNAL_ERROR', message: error.message });
    }
  });
  
  // Cancel reservation
  router.delete('/flights/:flightId/reservations/:bookingRef', async (req, res) => {
    try {
      const { flightId, bookingRef } = req.params;
      const result = await reservationService.cancelReservation(flightId, bookingRef);
      
      if (result.success) {
        res.json(result);
      } else {
        res.status(404).json(result);
      }
    } catch (error) {
      res.status(500).json({ error: 'INTERNAL_ERROR', message: error.message });
    }
  });
  
  // Get availability
  router.get('/flights/:flightId/availability', async (req, res) => {
    try {
      const { flightId } = req.params;
      const availability = await reservationService.getAvailability(flightId);
      res.json(availability);
    } catch (error) {
      res.status(500).json({ error: 'INTERNAL_ERROR', message: error.message });
    }
  });
  
  return router;
};

module.exports = {
  DistributedSeatReservation,
  createSeatReservationMiddleware,
  createSeatReservationRoutes
};

// Example usage:
/*
const express = require('express');
const { DistributedSeatReservation, createSeatReservationRoutes } = require('./distributedSeatReservation');

const app = express();
app.use(express.json());

const reservationService = new DistributedSeatReservation('redis://localhost:6379');

// Initialize flights
async function initializeFlights() {
  await reservationService.initializeFlight('EK202', 180);
  await reservationService.initializeFlight('QR832', 250);
}

initializeFlights().then(() => {
  app.use('/api', createSeatReservationRoutes(reservationService));
  
  app.listen(3000, () => {
    console.log('Seat reservation service running on port 3000');
  });
});
*/