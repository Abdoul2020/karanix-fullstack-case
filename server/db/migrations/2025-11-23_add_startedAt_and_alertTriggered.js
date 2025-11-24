// src/migrations/2025-11-23_add_startedAt_and_alertTriggered.js

import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();
import Operation from '../../models/Operations.js';

async function up() {
  console.log('Running migration: add startedAt & alertTriggered to Operation');
  await Operation.updateMany(
    {},
    {
      $set: {
        startedAt: null,
        alertTriggered: false
      }
    }
  );
  console.log('Migration complete.');
}

async function down() {
  console.log('Reverting migration: remove startedAt & alertTriggered from Operation');
  await Operation.updateMany(
    {},
    {
      $unset: {
        startedAt: "",
        alertTriggered: ""
      }
    }
  );
  console.log('Revert complete.');
}

async function run() {
  try {
    await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    await up();
    await mongoose.disconnect();
  } catch (err) {
    console.error('Migration error:', err);
    process.exit(1);
  }
}

if (import.meta.url === new URL(import.meta.url).href) {
  run();
}

export { up, down };
