import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

import User from '../../models/User.js';
import Vehicle from '../../models/Vehicle.js';
import Operation from '../../models/Operations.js';
import Pax from '../../models/Pax.js';

async function seed() {
  console.log('Starting seed...');

  // Clear collections
  await Promise.all([
    User.deleteMany({}),
    Vehicle.deleteMany({}),
    Operation.deleteMany({}),
    Pax.deleteMany({})
  ]);
  console.log('Collections cleared.');

  // Create users
  const admin = new User({ username: 'admin1', role: 'admin' });
  await admin.setPasswordHash('password123');
  await admin.save();

  const manager = new User({ username: 'manager1', role: 'manager' });
  await manager.setPasswordHash('password123');
  await manager.save();

  const driver = new User({ username: 'driver1', role: 'driver' });
  await driver.setPasswordHash('password123');
  await driver.save();

  const guide = new User({ username: 'guide1', role: 'manager' });
  await guide.setPasswordHash('password123');
  await guide.save();

  console.log('Users created.');

  // Create vehicle
  const vehicle = await Vehicle.create({
    vehicleId: 'V001',
    licensePlate: 'ABC-1234',
    make: 'Toyota',
    model: 'Hiace',
    year: 2020,
    driverId: admin._id
  });
  console.log('Vehicle created:', vehicle._id);

  // Create operation
  const today = new Date();
  const todayUTC = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate(), 0, 0, 0, 0));
  const operation = await Operation.create({
    code: 'OP1001',
    tourName: 'City Tour Antalya',
    tourDate: todayUTC,
    startTime: todayUTC,
    vehicleId: vehicle._id,
    driverId: admin._id,
    guideId: admin._id,
    totalPax: 3,
    checkInCount: 0,
    route: [
      { lat: 37.0, lng: 40.0 },
      { lat: 37.1, lng: 40.1 },
      { lat: 37.2, lng: 40.2 }
    ],
    pickupPoints: [
      {
        "lat": 40.7128,
        "lng": -74.0060,
        "address": "123 Main Street, New York, NY"
    },
    {
        "lat": 40.7580,
        "lng": -73.9855,
        "address": "456 Broadway, New York, NY"
    },
    {
        "lat": 40.7505,
        "lng": -73.9934,
        "address": "789 5th Avenue, New York, NY"
    },
    {
        "lat": 40.7282,
        "lng": -73.9942,
        "address": "321 Greenwich Street, New York, NY"
    },
    {
        "lat": 40.7614,
        "lng": -73.9776,
        "address": "654 Central Park West, New York, NY"
    }
    ],
    status: 'planned',
    startedAt: null,
    alertTriggered: false
  });
  console.log('Operation created:', operation._id);

  // Create pax
  const paxList = [];
  for (let i = 1; i <= 5; i++) {
    paxList.push({
      name: `Passenger ${i}`,
      phone: `555-000${i}`,
      pickupPoint: {
        lat: 37.0 + i * 0.01,
        lng: 40.0 + i * 0.01,
        address: `Pickup Point ${i}`
      },
      seatNo: i,
      status: 'waiting',
      reservationId: `RES${1000 + i}`,
      operationId: operation._id,
      notes: ''
    });
  }
  await Pax.insertMany(paxList);
  console.log('Passengers created:', paxList.length);

  console.log('Seed complete.');
}

async function run() {
  try {
    await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    await seed();
    await mongoose.disconnect();
    console.log('Disconnected after seed.');
  } catch (err) {
    console.error('Seeding error:', err);
    process.exit(1);
  }
}

if (import.meta.url === new URL(import.meta.url).href) {
  run();
}

export { seed };
