const mongoose = require("../db");

const messageSchema = new mongoose.Schema({
  roomId: String,
  username: String,
  message: String,
  timestamp: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model("Message", messageSchema);