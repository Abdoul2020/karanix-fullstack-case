import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

import User from '../../models/User.js';
import Vehicle from '../../models/Vehicle.js';
import Operation from '../../models/Operations.js';
import Pax from '../../models/Pax.js';
import VehicleHeartbeat from '../../models/VehicleHeartbeat.js';

async function seed() {
  console.log('Starting seed...');

  // Clear collections
  await Promise.all([
    User.deleteMany({}),
    Vehicle.deleteMany({}),
    Operation.deleteMany({}),
    Pax.deleteMany({}),
    VehicleHeartbeat.deleteMany({})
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

  // Define pickup points (New York coordinates)
  const pickupPoints = [
    {
      lat: 40.7128,
      lng: -74.0060,
      address: "123 Main Street, New York, NY"
    },
    {
      lat: 40.7580,
      lng: -73.9855,
      address: "456 Broadway, New York, NY"
    },
    {
      lat: 40.7505,
      lng: -73.9934,
      address: "789 5th Avenue, New York, NY"
    },
    {
      lat: 40.7282,
      lng: -73.9942,
      address: "321 Greenwich Street, New York, NY"
    },
    {
      lat: 40.7614,
      lng: -73.9776,
      address: "654 Central Park West, New York, NY"
    }
  ];

  // Create route from pickup points (for smooth movement)
  const route = pickupPoints.map(point => ({ lat: point.lat, lng: point.lng }));

  // Create vehicle with initial position at first pickup point
  const vehicle = await Vehicle.create({
    vehicleId: 'V001',
    licensePlate: 'ABC-1234',
    make: 'Toyota',
    model: 'Hiace',
    year: 2020,
    driverId: admin._id,
    lastKnownLat: pickupPoints[0].lat,
    lastKnownLng: pickupPoints[0].lng,
    lastPing: new Date()
  });
  console.log('Vehicle created:', vehicle._id);

  // Create operation
  const today = new Date();
  const todayUTC = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate(), 0, 0, 0, 0));
  const operation = await Operation.create({
    code: 'OP1001',
    tourName: 'City Tour New York',
    tourDate: todayUTC,
    startTime: todayUTC,
    vehicleId: vehicle._id,
    driverId: admin._id,
    guideId: admin._id,
    totalPax: 5,
    checkInCount: 0,
    route: route,
    pickupPoints: pickupPoints,
    status: 'active', 
    startedAt: new Date(), 
    alertTriggered: false,
    lastKnownLat: pickupPoints[0].lat,
    lastKnownLng: pickupPoints[0].lng
  });
  console.log('Operation created:', operation._id);

  // Create pax - assign each passenger to a pickup point
  const paxList = [];
  for (let i = 0; i < 5; i++) {
    const pickupPoint = pickupPoints[i];
    paxList.push({
      name: `Passenger ${i + 1}`,
      phone: `555-000${i + 1}`,
      pickupPoint: {
        lat: pickupPoint.lat,
        lng: pickupPoint.lng,
        address: pickupPoint.address
      },
      seatNo: i + 1,
      status: 'waiting',
      reservationId: `RES${1000 + i + 1}`,
      operationId: operation._id,
      notes: ''
    });
  }
  await Pax.insertMany(paxList);
  console.log('Passengers created:', paxList.length);

  // Create initial heartbeat record for the vehicle at first pickup point
  await VehicleHeartbeat.create({
    vehicleId: vehicle._id,
    lat: pickupPoints[0].lat,
    lng: pickupPoints[0].lng,
    speed: 0,
    heading: 0
  });
  console.log('Initial vehicle heartbeat created.');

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
