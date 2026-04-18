const mongoose = require("../db");

const routeSchema = new mongoose.Schema({
  roomId: String,
  destination: String,
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model("Route", routeSchema);