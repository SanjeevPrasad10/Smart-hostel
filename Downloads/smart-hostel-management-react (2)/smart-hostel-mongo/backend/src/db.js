// db.js - MongoDB connection using Mongoose.
//
// Compare this to the old db.js (SQLite): instead of a schema of CREATE
// TABLE statements, MongoDB uses collections of documents, and Mongoose
// gives us schemas on top for validation -- "schema-on-write" like SQL,
// but each document can still have optional/nested fields without needing
// a migration, which is the main practical difference to be ready to talk
// about in an interview.

const mongoose = require('mongoose');

async function connectDB() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/smart_hostel';
  await mongoose.connect(uri);
  console.log('MongoDB connected:', mongoose.connection.name);
}

module.exports = connectDB;
