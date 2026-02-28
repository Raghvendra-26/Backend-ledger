const mongoose = require("mongoose");

function connectDB(params) {
  try {
    mongoose.connect(process.env.MONGODB_URI);
    console.log("Server is connected to DB.");
  } catch (error) {
    console.log("Dabase connection error");
    process.exit(1)
  }
}


module.exports = connectDB