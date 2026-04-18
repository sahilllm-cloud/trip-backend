const mongoose = require("mongoose");

mongoose.connect("mongodb+srv://sahilmasur99_db_user:MkWDAe3TbB0RtlMY@cluster0.yrcnnph.mongodb.net/tripDB");

const db = mongoose.connection;

db.on("connected", () => {
  console.log("MongoDB Connected ✅");
});

module.exports = mongoose;